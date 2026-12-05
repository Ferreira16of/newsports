import express from 'express';
import { timingSafeEqual } from 'node:crypto';
import { sportsProvider } from '../server/provider';
import { SofascoreProvider } from '../server/sofascore';
import { db } from '../server/db';
import { pollingEngine } from '../server/pollingEngine';
import { requireAdmin } from '../server/adminAuth';

const app = express();
const idPattern = /^\d{1,20}$/;
const validText = (value: unknown, max: number): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
app.disable('x-powered-by');
app.use(express.json({ limit: '3mb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString(), provider: 'Sofascore → ESPN fallback' }));
app.get('/api/live', async (_req, res) => {
  try { res.setHeader('Cache-Control', 'public, max-age=5, stale-while-revalidate=10'); res.json((await sportsProvider.live()).map(match => ({ ...match, isFollowed: db.isMatchFollowed(match.id) }))); }
  catch (error) { console.error('[api/live]', error); res.status(502).json({ error: 'O provedor de partidas está indisponível.' }); }
});
app.get('/api/calendar', async (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return res.status(400).json({ error: 'Data inválida; use AAAA-MM-DD.' });
  try { res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60'); res.json(await sportsProvider.calendar(date)); }
  catch (error) { console.error('[api/calendar]', error); res.status(502).json({ error: 'Calendário indisponível.' }); }
});
app.get('/api/match/:id', async (req, res) => {
  if (!idPattern.test(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  try { const match = await sportsProvider.match(req.params.id); return match ? res.json(match) : res.status(404).json({ error: 'Partida não encontrada.' }); }
  catch (error) { console.error('[api/match]', error); res.status(502).json({ error: 'Partida indisponível.' }); }
});
app.get('/api/match/:id/incidents', async (req, res) => {
  if (!idPattern.test(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  try { res.json(await sportsProvider.incidents(req.params.id) || []); } catch { res.status(502).json({ error: 'Incidentes indisponíveis.' }); }
});
app.get('/api/match/:id/statistics', async (req, res) => {
  if (!idPattern.test(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  try { res.json(await SofascoreProvider.getMatchStats(req.params.id) || null); } catch { res.status(502).json({ error: 'Estatísticas indisponíveis.' }); }
});
app.get('/api/match/:id/lineups', async (req, res) => {
  if (!idPattern.test(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  try { res.json(await SofascoreProvider.getMatchLineups(req.params.id) || null); } catch { res.status(502).json({ error: 'Escalações indisponíveis.' }); }
});
app.get('/api/articles', (req, res) => res.json(db.getArticles(typeof req.query.category === 'string' ? req.query.category.slice(0, 80) : undefined, typeof req.query.tag === 'string' ? req.query.tag.slice(0, 80) : undefined, typeof req.query.search === 'string' ? req.query.search.slice(0, 120) : undefined)));
app.get('/api/articles/:slug', (req, res) => { const article = db.getArticleBySlug(req.params.slug.slice(0, 180)); if (!article) return res.status(404).json({ error: 'Matéria não encontrada.' }); article.views += 1; res.json(article); });
app.post('/api/articles', requireAdmin, (req, res) => {
  const body = req.body || {};
  if (!validText(body.title, 180) || !validText(body.content, 30000)) return res.status(400).json({ error: 'Título e conteúdo são obrigatórios.' });
  if (body.coverImage && (!validText(body.coverImage, 2_500_000) || !/^(https:\/\/|data:image\/)/i.test(body.coverImage))) return res.status(400).json({ error: 'Imagem inválida.' });
  const article = db.addArticle({ title: body.title.trim(), subtitle: validText(body.subtitle, 300) ? body.subtitle.trim() : '', content: body.content.trim(), coverImage: validText(body.coverImage, 2_500_000) ? body.coverImage : '', author: { name: validText(body.author?.name, 100) ? body.author.name.trim() : 'Redação New Sports', role: validText(body.author?.role, 100) ? body.author.role.trim() : 'Jornalista esportivo', avatar: validText(body.author?.avatar, 1000) ? body.author.avatar : '' }, category: validText(body.category, 80) ? body.category : 'Geral', tags: Array.isArray(body.tags) ? body.tags.filter((tag: unknown) => validText(tag, 40)).slice(0, 12) : [], featured: body.featured === true });
  pollingEngine.broadcast('new_article', article); res.status(201).json(article);
});
app.delete('/api/articles/:id', requireAdmin, (req, res) => db.deleteArticle(req.params.id) ? res.json({ success: true }) : res.status(404).json({ error: 'Matéria não encontrada.' }));
app.get('/api/notes', (req, res) => res.json(db.getQuickNotes(typeof req.query.category === 'string' ? req.query.category.slice(0, 80) : undefined)));
app.post('/api/notes', requireAdmin, (req, res) => { const body = req.body || {}; if (!validText(body.text, 800)) return res.status(400).json({ error: 'Texto da nota obrigatório.' }); const note = db.addQuickNote({ text: body.text.trim(), category: validText(body.category, 60) ? body.category : 'URGENTE', imageUrl: validText(body.imageUrl, 2000) ? body.imageUrl : undefined, authorName: validText(body.authorName, 100) ? body.authorName : 'Redação New Sports' }); pollingEngine.broadcast('quick_note', note); res.status(201).json(note); });
app.delete('/api/notes/:id', requireAdmin, (req, res) => db.deleteQuickNote(req.params.id) ? res.json({ success: true }) : res.status(404).json({ error: 'Nota não encontrada.' }));
app.get('/api/notifications', (_req, res) => res.json(db.getNotifications()));
app.post('/api/notifications/read/:id', (req, res) => { db.markNotificationAsRead(req.params.id); res.json({ success: true }); });
app.post('/api/notifications/read-all', (_req, res) => { db.markAllNotificationsAsRead(); res.json({ success: true }); });
app.post('/api/follow/match', (req, res) => { const id = req.body?.matchId; if (!(typeof id === 'string' || typeof id === 'number') || !idPattern.test(String(id))) return res.status(400).json({ error: 'ID inválido.' }); res.json({ matchId: id, followed: db.toggleFollowMatch(id) }); });
app.post('/api/follow/team', (req, res) => { const name = req.body?.teamName; if (!validText(name, 100)) return res.status(400).json({ error: 'Time inválido.' }); res.json({ teamName: name.trim(), followed: db.toggleFollowTeam(name.trim()) }); });
app.get('/api/follow/status', (_req, res) => res.json({ matches: db.getFollowedMatches(), teams: db.getFollowedTeams() }));
app.get('/api/admin/polling-stats', requireAdmin, (_req, res) => res.json(pollingEngine.getStats()));
app.get('/api/cron', async (req, res) => {
  const expected = Buffer.from(process.env.CRON_SECRET || '');
  const supplied = Buffer.from(req.header('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1] || '');
  if (expected.length < 24 || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return res.status(401).json({ error: 'Autenticação do cron inválida.' });
  try { await pollingEngine.poll(); res.json({ ok: true, stats: pollingEngine.getStats() }); }
  catch (error) { console.error('[api/cron]', error); res.status(500).json({ error: 'Falha no ciclo de atualização.' }); }
});

export default app;
