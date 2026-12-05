import express, { Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { SofascoreProvider } from './sofascore';
import { sportsProvider } from './provider';
import { db } from './db';
import { pollingEngine } from './pollingEngine';
import { requireAdmin } from './adminAuth';

const EVENT_ID = /^\d{1,20}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const stringField = (value: unknown, max: number) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;

export const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '3mb' }));
app.use(express.urlencoded({ limit: '3mb', extended: false }));

app.get('/api/health', (_req: Request, res: Response) => res.json({ status: 'ok', time: new Date().toISOString(), provider: 'Sofascore → ESPN fallback' }));
app.post('/api/upload', requireAdmin, (req: Request, res: Response) => {
  const { image, name } = req.body || {};
  if (typeof image !== 'string' || !/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > 2_500_000) return res.status(400).json({ error: 'Imagem inválida ou acima do limite.' });
  return res.json({ url: image, name: stringField(name, 120) ? name : 'imagem-new-sports' });
});
app.get('/api/live', async (_req, res) => {
  try { res.setHeader('Cache-Control', 'public, max-age=5, stale-while-revalidate=10'); res.json((await sportsProvider.live()).map(match => ({ ...match, isFollowed: db.isMatchFollowed(match.id) }))); }
  catch (error) { console.error('[api/live]', error); res.status(502).json({ error: 'O provedor de partidas está indisponível.' }); }
});
app.get('/api/match/:id', async (req, res) => {
  if (!EVENT_ID.test(req.params.id)) return res.status(400).json({ error: 'ID de partida inválido.' });
  try { const match = await sportsProvider.match(req.params.id); if (!match) return res.status(404).json({ error: 'Partida não encontrada.' }); res.setHeader('Cache-Control', 'public, max-age=5, stale-while-revalidate=10'); res.json({ ...match, isFollowed: db.isMatchFollowed(match.id) }); }
  catch (error) { console.error('[api/match]', error); res.status(502).json({ error: 'Não foi possível consultar a partida.' }); }
});
app.get('/api/match/:id/incidents', async (req, res) => {
  if (!EVENT_ID.test(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  try { res.json(await sportsProvider.incidents(req.params.id) || []); } catch (error) { console.error('[api/incidents]', error); res.status(502).json({ error: 'Incidentes indisponíveis.' }); }
});
app.get('/api/match/:id/statistics', async (req, res) => {
  if (!EVENT_ID.test(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  try { res.json(await SofascoreProvider.getMatchStats(req.params.id) || null); } catch (error) { console.error('[api/statistics]', error); res.status(502).json({ error: 'Estatísticas indisponíveis.' }); }
});
app.get('/api/match/:id/lineups', async (req, res) => {
  if (!EVENT_ID.test(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  try { res.json(await SofascoreProvider.getMatchLineups(req.params.id) || null); } catch (error) { console.error('[api/lineups]', error); res.status(502).json({ error: 'Escalações indisponíveis.' }); }
});
app.get('/api/calendar', async (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().slice(0, 10);
  if (!DATE.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return res.status(400).json({ error: 'Data inválida; use AAAA-MM-DD.' });
  try { const matches = await sportsProvider.calendar(date); res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60'); res.json(matches.map(match => ({ ...match, isFollowed: db.isMatchFollowed(match.id) }))); }
  catch (error) { console.error('[api/calendar]', error); res.status(502).json({ error: 'Calendário indisponível.' }); }
});
app.get('/api/articles', (req, res) => res.json(db.getArticles(typeof req.query.category === 'string' ? req.query.category.slice(0, 80) : undefined, typeof req.query.tag === 'string' ? req.query.tag.slice(0, 80) : undefined, typeof req.query.search === 'string' ? req.query.search.slice(0, 120) : undefined)));
app.get('/api/articles/:slug', (req, res) => { const article = db.getArticleBySlug(req.params.slug.slice(0, 180)); if (!article) return res.status(404).json({ error: 'Matéria não encontrada.' }); article.views = (article.views || 0) + 1; res.json(article); });
app.post('/api/articles', requireAdmin, (req, res) => {
  const body = req.body || {};
  if (!stringField(body.title, 180) || !stringField(body.content, 30000)) return res.status(400).json({ error: 'Título e conteúdo são obrigatórios.' });
  if (body.coverImage && (!stringField(body.coverImage, 2_500_000) || !/^(https:\/\/|data:image\/)/i.test(body.coverImage))) return res.status(400).json({ error: 'Imagem inválida.' });
  const created = db.addArticle({ title: body.title.trim(), subtitle: stringField(body.subtitle, 300) ? body.subtitle.trim() : '', content: body.content.trim(), coverImage: stringField(body.coverImage, 2_500_000) ? body.coverImage : '', author: { name: stringField(body.author?.name, 100) ? body.author.name.trim() : 'Redação New Sports', role: stringField(body.author?.role, 100) ? body.author.role.trim() : 'Jornalista esportivo', avatar: stringField(body.author?.avatar, 1000) ? body.author.avatar : '' }, category: stringField(body.category, 80) ? body.category : 'Geral', tags: Array.isArray(body.tags) ? body.tags.filter((tag: unknown) => stringField(tag, 40)).slice(0, 12) : [], featured: body.featured === true });
  pollingEngine.broadcast('new_article', created); res.status(201).json(created);
});
app.delete('/api/articles/:id', requireAdmin, (req, res) => db.deleteArticle(req.params.id) ? res.json({ success: true }) : res.status(404).json({ error: 'Matéria não encontrada.'));
app.get('/api/notes', (req, res) => res.json(db.getQuickNotes(typeof req.query.category === 'string' ? req.query.category.slice(0, 80) : undefined)));
app.post('/api/notes', requireAdmin, (req, res) => { const body = req.body || {}; if (!stringField(body.text, 800)) return res.status(400).json({ error: 'Texto da nota obrigatório (até 800 caracteres).' }); const note = db.addQuickNote({ text: body.text.trim(), category: stringField(body.category, 60) ? body.category : 'URGENTE', imageUrl: stringField(body.imageUrl, 2000) ? body.imageUrl : undefined, authorName: stringField(body.authorName, 100) ? body.authorName : 'Redação New Sports' }); pollingEngine.broadcast('quick_note', note); res.status(201).json(note); });
app.delete('/api/notes/:id', requireAdmin, (req, res) => db.deleteQuickNote(req.params.id) ? res.json({ success: true }) : res.status(404).json({ error: 'Nota não encontrada.'));
app.get('/api/notifications', (_req, res) => res.json(db.getNotifications()));
app.post('/api/notifications/read/:id', (req, res) => { db.markNotificationAsRead(req.params.id); res.json({ success: true }); });
app.post('/api/notifications/read-all', (_req, res) => { db.markAllNotificationsAsRead(); res.json({ success: true }); });
app.post('/api/follow/match', (req, res) => { const id = req.body?.matchId; if (!(typeof id === 'string' || typeof id === 'number') || !EVENT_ID.test(String(id))) return res.status(400).json({ error: 'ID inválido.' }); res.json({ matchId: id, followed: db.toggleFollowMatch(id) }); });
app.post('/api/follow/team', (req, res) => { const name = req.body?.teamName; if (!stringField(name, 100)) return res.status(400).json({ error: 'Time inválido.' }); res.json({ teamName: name.trim(), followed: db.toggleFollowTeam(name.trim()) }); });
app.get('/api/follow/status', (_req, res) => res.json({ matches: db.getFollowedMatches(), teams: db.getFollowedTeams() }));
app.get('/api/events-stream', (req, res) => { res.setHeader('Content-Type', 'text/event-stream'); res.setHeader('Cache-Control', 'no-cache, no-transform'); res.setHeader('Connection', 'keep-alive'); res.flushHeaders?.(); pollingEngine.addSseClient(res); res.write(`event: connected\\ndata: ${JSON.stringify({ status: 'connected', time: Date.now() })}\\n\\n`); const ping = setInterval(() => { if (!res.writableEnded) res.write(': ping\\n\\n'); }, 25000); req.on('close', () => clearInterval(ping)); });
app.post('/api/admin/simulate-goal', requireAdmin, (req, res) => { const { team, opponent, score, scorer, minute } = req.body || {}; if (![team, opponent, score, scorer].every(value => stringField(value, 100))) return res.status(400).json({ error: 'Dados de simulação inválidos.' }); res.json({ success: true, notification: pollingEngine.triggerSimulatedGoal(team, opponent, score, scorer, minute) }); });
app.post('/api/admin/simulate-card', requireAdmin, (req, res) => { const { team, player, isRed, minute } = req.body || {}; if (!stringField(team, 100) || !stringField(player, 100)) return res.status(400).json({ error: 'Dados de simulação inválidos.' }); res.json({ success: true, notification: pollingEngine.triggerSimulatedCard(team, player, isRed === true, minute) }); });
app.get('/api/admin/polling-stats', requireAdmin, (_req, res) => res.json(pollingEngine.getStats()));
app.get('/api/cron', async (req, res) => {
  const expected = process.env.CRON_SECRET || '';
  const bearer = req.header('authorization')?.match(/^Bearer\\s+(.+)$/i)?.[1] || '';
  const supplied = Buffer.from(bearer);
  const secret = Buffer.from(expected);
  if (secret.length < 24 || supplied.length !== secret.length || !timingSafeEqual(supplied, secret)) return res.status(401).json({ error: 'Autenticação do cron inválida.' });
  try { await pollingEngine.poll(); res.json({ ok: true, stats: pollingEngine.getStats() }); }
  catch (error) { console.error('[api/cron]', error); res.status(500).json({ error: 'Falha no ciclo de atualização.' }); }
});
