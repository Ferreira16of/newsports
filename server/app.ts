// New Sports — app Express com TODAS as rotas da API.
// Mesmo contrato do api/[...path].ts do backup, adaptado para Supabase.
// Erros: 400 entrada inválida, 404 não achado, 502 provedor indisponível.
// 500 só com log. Nenhum log inclui segredos.
import express, { type Express, type Request, type Response } from 'express';
import { sportsProvider, isEspnId, isSofascoreId } from './provider.js';
import {
  addArticle,
  addNote,
  deleteArticle,
  deleteNote,
  getArticleBySlug,
  getArticles,
  getNotes,
  getNotifications,
} from './store.js';
import { pollingEngine } from './polling.js';
import { isAdminToken, requireAdmin, requireCronSecret } from './adminAuth.js';
import { bearerToken, getUserIdFromToken, isSupabaseAuthConfigured } from './auth.js';
import {
  fanout,
  removeSubscription,
  sendTestPush,
  toggleFollowMatch,
  toggleFollowTeam,
  upsertSubscription,
  vapidPublicKey,
  type PushPrefs,
} from './push.js';

export const app: Express = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '3mb' }));

const idPattern = /^(?:espn-)?\d{1,20}$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const validText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const validDate = (value: string): boolean =>
  datePattern.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

function logError(route: string, error: unknown): void {
  console.error(`[${route}]`, error instanceof Error ? error.message : String(error));
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------------------------------------------------------------------------
// Saúde / dados ao vivo
// ---------------------------------------------------------------------------
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', time: new Date().toISOString(), provider: 'Sofascore → ESPN fallback' });
});

app.get('/api/live', async (_req: Request, res: Response) => {
  try {
    res.setHeader('Cache-Control', 'public, max-age=5, stale-while-revalidate=10');
    res.json(await sportsProvider.live());
  } catch (error) {
    logError('api/live', error);
    res.status(502).json({ error: 'O provedor de partidas está indisponível.' });
  }
});

app.get('/api/calendar', async (req: Request, res: Response) => {
  const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().slice(0, 10);
  if (!validDate(date)) return res.status(400).json({ error: 'Data inválida; use AAAA-MM-DD.' });
  try {
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json(await sportsProvider.calendar(date));
  } catch (error) {
    logError('api/calendar', error);
    res.status(502).json({ error: 'Calendário indisponível.' });
  }
});

app.get('/api/match/:id', async (req: Request, res: Response) => {
  if (!idPattern.test(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  try {
    const match = await sportsProvider.match(req.params.id);
    return match ? res.json(match) : res.status(404).json({ error: 'Partida não encontrada.' });
  } catch (error) {
    logError('api/match', error);
    res.status(502).json({ error: 'Partida indisponível.' });
  }
});

app.get('/api/match/:id/incidents', async (req: Request, res: Response) => {
  if (!idPattern.test(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  try {
    res.json((await sportsProvider.incidents(req.params.id)) ?? []);
  } catch (error) {
    logError('api/incidents', error);
    res.status(502).json({ error: 'Incidentes indisponíveis.' });
  }
});

// Estatísticas / escalações: id ESPN usa o summary (dado real da mesma
// fonte do detalhe); id Sofascore usa o caminho atual (null enquanto o
// Sofascore estiver bloqueado). Sem dado real, a rota retorna null — nunca
// inventa números nem escalação. Ver server/ENDPOINTS_TESTADOS.md e
// server/SOFASCORE_INVESTIGACAO_2026-12-08.md §4.
app.get('/api/match/:id/statistics', async (req: Request, res: Response) => {
  if (!isSofascoreId(req.params.id) && !isEspnId(req.params.id)) {
    return res.status(400).json({ error: 'ID inválido.' });
  }
  try {
    res.json((await sportsProvider.statistics(req.params.id)) ?? null);
  } catch (error) {
    logError('api/statistics', error);
    res.json(null);
  }
});

app.get('/api/match/:id/lineups', async (req: Request, res: Response) => {
  if (!isSofascoreId(req.params.id) && !isEspnId(req.params.id)) {
    return res.status(400).json({ error: 'ID inválido.' });
  }
  try {
    res.json((await sportsProvider.lineups(req.params.id)) ?? null);
  } catch (error) {
    logError('api/lineups', error);
    res.json(null);
  }
});

// ---------------------------------------------------------------------------
// Artigos (só o admin publica; nada é inventado pelo servidor)
// ---------------------------------------------------------------------------
app.get('/api/articles', async (req: Request, res: Response) => {
  try {
    res.json(
      await getArticles({
        category: typeof req.query.category === 'string' ? req.query.category.slice(0, 80) : undefined,
        tag: typeof req.query.tag === 'string' ? req.query.tag.slice(0, 80) : undefined,
        search: typeof req.query.search === 'string' ? req.query.search.slice(0, 120) : undefined,
      }),
    );
  } catch (error) {
    logError('api/articles', error);
    res.status(500).json({ error: 'Falha ao listar matérias.' });
  }
});

app.get('/api/articles/:slug', async (req: Request, res: Response) => {
  try {
    const article = await getArticleBySlug(req.params.slug.slice(0, 180));
    if (!article) return res.status(404).json({ error: 'Matéria não encontrada.' });
    res.json(article);
  } catch (error) {
    logError('api/articles/:slug', error);
    res.status(500).json({ error: 'Falha ao carregar matéria.' });
  }
});

app.post('/api/articles', requireAdmin, async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  if (!validText(body.title, 180) || !validText(body.content, 30000)) {
    return res.status(400).json({ error: 'Título e conteúdo são obrigatórios.' });
  }
  if (
    body.coverImage &&
    (!validText(body.coverImage, 2_500_000) || !/^(\/|https:\/\/|data:image\/)/i.test(body.coverImage))
  ) {
    return res.status(400).json({ error: 'Imagem inválida.' });
  }
  const status = body.status === 'draft' ? 'draft' : 'published';
  const author = (body.author ?? {}) as Record<string, unknown>;
  try {
    const article = await addArticle({
      title: (body.title as string).trim(),
      subtitle: validText(body.subtitle, 300) ? (body.subtitle as string).trim() : '',
      content: (body.content as string).trim(),
      coverImage: validText(body.coverImage, 2_500_000) ? (body.coverImage as string) : '',
      authorName: validText(author.name, 100) ? (author.name as string).trim() : 'Redação New Sports',
      authorRole: validText(author.role, 100) ? (author.role as string).trim() : 'Jornalista esportivo',
      category: validText(body.category, 80) ? (body.category as string) : 'Geral',
      tags: Array.isArray(body.tags)
        ? (body.tags as unknown[]).filter((t): t is string => validText(t, 40)).slice(0, 12)
        : [],
      featured: body.featured === true,
      status,
    });
    pollingEngine.broadcast('new_article', article);
    if (status === 'published') {
      void fanout({
        id: `article-${article.slug}`,
        type: 'NEW_ARTICLE',
        title: '📰 Nova Matéria Publicada',
        message: article.title,
        timestamp: Date.now(),
        articleSlug: article.slug,
      }).catch(() => undefined);
    }
    res.status(201).json(article);
  } catch (error) {
    logError('api/articles POST', error);
    res.status(500).json({ error: 'Falha ao publicar matéria.' });
  }
});

app.delete('/api/articles/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const ok = await deleteArticle(req.params.id.slice(0, 100));
    return ok ? res.json({ success: true }) : res.status(404).json({ error: 'Matéria não encontrada.' });
  } catch (error) {
    logError('api/articles DELETE', error);
    res.status(500).json({ error: 'Falha ao excluir matéria.' });
  }
});

// ---------------------------------------------------------------------------
// Notas rápidas
// ---------------------------------------------------------------------------
app.get('/api/notes', async (req: Request, res: Response) => {
  try {
    res.json(
      await getNotes(typeof req.query.category === 'string' ? req.query.category.slice(0, 80) : undefined),
    );
  } catch (error) {
    logError('api/notes', error);
    res.status(500).json({ error: 'Falha ao listar notas.' });
  }
});

app.post('/api/notes', requireAdmin, async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  if (!validText(body.text, 800)) {
    return res.status(400).json({ error: 'Texto da nota obrigatório (até 800 caracteres).' });
  }
  try {
    const note = await addNote({
      text: (body.text as string).trim(),
      category: validText(body.category, 60) ? (body.category as string) : 'URGENTE',
      imageUrl: validText(body.imageUrl, 2000) ? (body.imageUrl as string) : undefined,
      authorName: validText(body.authorName, 100) ? (body.authorName as string) : 'Redação New Sports',
    });
    pollingEngine.broadcast('quick_note', note);
    void fanout({
      id: `note-${note.id}`,
      type: 'QUICK_NOTE',
      title: `⚡ Nota Rápida: ${note.category}`,
      message: note.text.slice(0, 120),
      timestamp: Date.now(),
    }).catch(() => undefined);
    res.status(201).json(note);
  } catch (error) {
    logError('api/notes POST', error);
    res.status(500).json({ error: 'Falha ao publicar nota.' });
  }
});

app.delete('/api/notes/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const ok = await deleteNote(req.params.id.slice(0, 100));
    return ok ? res.json({ success: true }) : res.status(404).json({ error: 'Nota não encontrada.' });
  } catch (error) {
    logError('api/notes DELETE', error);
    res.status(500).json({ error: 'Falha ao excluir nota.' });
  }
});

// ---------------------------------------------------------------------------
// Notificações (registro, últimas 50)
// ---------------------------------------------------------------------------
app.get('/api/notifications', async (_req: Request, res: Response) => {
  try {
    res.json(await getNotifications());
  } catch (error) {
    logError('api/notifications', error);
    res.status(500).json({ error: 'Falha ao listar notificações.' });
  }
});

// ---------------------------------------------------------------------------
// Web Push
// ---------------------------------------------------------------------------
app.get('/api/push/vapid-public-key', (_req: Request, res: Response) => {
  const publicKey = vapidPublicKey();
  if (!publicKey) return res.status(503).json({ error: 'Web Push não configurado.' });
  res.json({ publicKey });
});

function parsePrefs(raw: unknown): PushPrefs {
  if (typeof raw !== 'object' || raw === null) return {};
  const p = raw as Record<string, unknown>;
  const out: PushPrefs = {};
  for (const key of ['goals', 'cards', 'matchStartEnd', 'articles', 'quickNotes'] as const) {
    if (typeof p[key] === 'boolean') out[key] = p[key];
  }
  return out;
}

app.post('/api/push/subscribe', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const sub = (body.subscription ?? {}) as Record<string, unknown>;
  const keys = (sub.keys ?? {}) as Record<string, unknown>;
  if (
    !validText(sub.endpoint, 2000) ||
    !(sub.endpoint as string).startsWith('https://') ||
    !validText(keys.p256dh, 500) ||
    !validText(keys.auth, 500)
  ) {
    return res.status(400).json({ error: 'Subscription inválida.' });
  }
  // Vínculo com a conta (fase 2): com login, o access token do Supabase é
  // validado no servidor (GET /auth/v1/user) e a inscrição carrega o
  // user_id. O user_id enviado pelo cliente NUNCA é confiado. Sem login,
  // a inscrição fica anônima (user_id null). Token inválido = 401.
  let userId: string | null = null;
  const token = bearerToken(req);
  if (token) {
    if (!isSupabaseAuthConfigured()) {
      logError('api/push/subscribe', new Error('SUPABASE_URL/SUPABASE_ANON_KEY ausentes.'));
      return res.status(500).json({ error: 'Login mal configurado no servidor.' });
    }
    userId = await getUserIdFromToken(token);
    if (!userId) {
      return res.status(401).json({ error: 'Sessão inválida ou expirada. Entre novamente.' });
    }
  }
  try {
    await upsertSubscription(
      {
        endpoint: sub.endpoint as string,
        p256dh: keys.p256dh as string,
        auth: keys.auth as string,
        prefs: parsePrefs(body.prefs),
      },
      userId,
    );
    res.json({ success: true });
  } catch (error) {
    logError('api/push/subscribe', error);
    res.status(500).json({ error: 'Falha ao salvar subscription.' });
  }
});

// POST /api/push/test — notificação de teste (contrato com o frontend).
// Auth: Bearer <access_token Supabase> (validado no servidor) ou o token
// de admin do projeto. Usuário logado: envia só às inscrições dele;
// admin: envia a todas as inscrições. Resposta { sent: number }.
// Sem login real não há como receber um push de verdade neste ambiente
// (0 inscrições medidas antes); o teste real com o usuário está documentado.
app.post('/api/push/test', async (req: Request, res: Response) => {
  const token = bearerToken(req);
  if (!token) return res.status(401).json({ error: 'Autenticação necessária.' });
  let userId: string | null = null;
  if (!isAdminToken(token)) {
    if (!isSupabaseAuthConfigured()) {
      logError('api/push/test', new Error('SUPABASE_URL/SUPABASE_ANON_KEY ausentes.'));
      return res.status(500).json({ error: 'Login mal configurado no servidor.' });
    }
    userId = await getUserIdFromToken(token);
    if (!userId) {
      return res.status(401).json({ error: 'Sessão inválida ou expirada. Entre novamente.' });
    }
  }
  try {
    const sent = await sendTestPush(userId);
    res.json({ sent });
  } catch (error) {
    logError('api/push/test', error);
    res.status(500).json({ error: 'Falha ao enviar notificação de teste.' });
  }
});

app.post('/api/push/unsubscribe', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  if (!validText(body.endpoint, 2000)) return res.status(400).json({ error: 'Endpoint inválido.' });
  try {
    await removeSubscription(body.endpoint as string);
    res.json({ success: true });
  } catch (error) {
    logError('api/push/unsubscribe', error);
    res.status(500).json({ error: 'Falha ao remover subscription.' });
  }
});

app.post('/api/push/follow', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  if (!validText(body.endpoint, 2000) || typeof body.matchId !== 'string' || !idPattern.test(body.matchId)) {
    return res.status(400).json({ error: 'Endpoint ou partida inválidos.' });
  }
  try {
    const followed = await toggleFollowMatch(body.endpoint as string, body.matchId);
    res.json({ matchId: body.matchId, followed });
  } catch (error) {
    if ((error as Error).message.includes('não encontrada')) {
      return res.status(404).json({ error: 'Subscription não encontrada. Ative as notificações primeiro.' });
    }
    logError('api/push/follow', error);
    res.status(500).json({ error: 'Falha ao seguir partida.' });
  }
});

app.post('/api/push/follow-team', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  if (!validText(body.endpoint, 2000) || !validText(body.teamName, 100)) {
    return res.status(400).json({ error: 'Endpoint ou time inválidos.' });
  }
  try {
    const followed = await toggleFollowTeam(body.endpoint as string, (body.teamName as string).trim());
    res.json({ teamName: (body.teamName as string).trim(), followed });
  } catch (error) {
    if ((error as Error).message.includes('não encontrada')) {
      return res.status(404).json({ error: 'Subscription não encontrada. Ative as notificações primeiro.' });
    }
    logError('api/push/follow-team', error);
    res.status(500).json({ error: 'Falha ao seguir time.' });
  }
});

// ---------------------------------------------------------------------------
// Admin / cron / sitemap
// ---------------------------------------------------------------------------
app.get('/api/admin/polling-stats', requireAdmin, (_req: Request, res: Response) => {
  res.json(pollingEngine.getStats());
});

app.get('/api/cron', async (req: Request, res: Response) => {
  if (!requireCronSecret(req, res)) return;
  try {
    await pollingEngine.poll();
    res.json({ ok: true, stats: pollingEngine.getStats() });
  } catch (error) {
    logError('api/cron', error);
    res.status(500).json({ error: 'Falha no ciclo de atualização.' });
  }
});

app.get('/api/sitemap.xml', async (req: Request, res: Response) => {
  try {
    const base = `${req.protocol}://${req.get('host')}`;
    const articles = await getArticles();
    const urls = ['/', '/noticias', '/notas', '/ao-vivo', '/calendario'];
    const entries = urls
      .map((u) => `  <url><loc>${base}${u}</loc></url>`)
      .join('\n');
    const articleEntries = articles
      .map((a) => `  <url><loc>${base}/noticias/${escapeXml(a.slug)}</loc></url>`)
      .join('\n');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n${articleEntries}\n</urlset>`,
    );
  } catch (error) {
    logError('api/sitemap.xml', error);
    res.status(500).json({ error: 'Falha ao gerar sitemap.' });
  }
});

export default app;
