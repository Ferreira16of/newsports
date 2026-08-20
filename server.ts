import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { SofascoreProvider } from './server/sofascore';
import { db } from './server/db';
import { pollingEngine } from './server/pollingEngine';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // Start background live polling engine
  pollingEngine.start(12000);

  // ================= API ROUTES ================= //

  // Health check
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Image upload endpoint (stores and returns data URI or image object)
  app.post('/api/upload', (req: Request, res: Response) => {
    try {
      const { image, name } = req.body;
      if (!image) {
        return res.status(400).json({ error: 'Nenhuma imagem fornecida' });
      }
      // Image data URL is validated and returned
      res.json({ url: image, name: name || 'uploaded-image.png' });
    } catch (err: any) {
      res.status(500).json({ error: 'Falha ao processar upload de imagem' });
    }
  });

  // 1. Live matches
  app.get('/api/live', async (req: Request, res: Response) => {
    try {
      const matches = await SofascoreProvider.getLiveMatches();
      // Enrich with user follow status
      const enriched = matches.map(m => ({
        ...m,
        isFollowed: db.isMatchFollowed(m.id)
      }));
      res.json(enriched);
    } catch (err: any) {
      console.error('Error fetching live matches:', err);
      res.status(500).json({ error: 'Failed to fetch live matches' });
    }
  });

  // 2. Match Details
  app.get('/api/match/:id', async (req: Request, res: Response) => {
    try {
      const match = await SofascoreProvider.getMatch(req.params.id);
      if (!match) {
        return res.status(404).json({ error: 'Match not found' });
      }
      res.json({
        ...match,
        isFollowed: db.isMatchFollowed(match.id)
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to fetch match details' });
    }
  });

  // 3. Match Incidents (Gols, Cartões, Substituições)
  app.get('/api/match/:id/incidents', async (req: Request, res: Response) => {
    try {
      const incidents = await SofascoreProvider.getMatchIncidents(req.params.id);
      res.json(incidents);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to fetch incidents' });
    }
  });

  // 4. Match Statistics
  app.get('/api/match/:id/statistics', async (req: Request, res: Response) => {
    try {
      const stats = await SofascoreProvider.getMatchStats(req.params.id);
      res.json(stats);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to fetch statistics' });
    }
  });

  // 5. Match Lineups
  app.get('/api/match/:id/lineups', async (req: Request, res: Response) => {
    try {
      const lineups = await SofascoreProvider.getMatchLineups(req.params.id);
      res.json(lineups);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to fetch lineups' });
    }
  });

  // 6. Calendar matches
  app.get('/api/calendar', async (req: Request, res: Response) => {
    try {
      const dateStr = (req.query.date as string) || new Date().toISOString().split('T')[0];
      const matches = await SofascoreProvider.getCalendarMatches(dateStr);
      const enriched = matches.map(m => ({
        ...m,
        isFollowed: db.isMatchFollowed(m.id)
      }));
      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to fetch calendar' });
    }
  });

  // 7. Articles (CRUD + Filter)
  app.get('/api/articles', (req: Request, res: Response) => {
    const category = req.query.category as string | undefined;
    const tag = req.query.tag as string | undefined;
    const search = req.query.search as string | undefined;
    const articles = db.getArticles(category, tag, search);
    res.json(articles);
  });

  app.get('/api/articles/:slug', (req: Request, res: Response) => {
    const article = db.getArticleBySlug(req.params.slug);
    if (!article) {
      return res.status(404).json({ error: 'Article not found' });
    }
    // Increment view count
    article.views = (article.views || 0) + 1;
    res.json(article);
  });

  app.post('/api/articles', (req: Request, res: Response) => {
    const { title, subtitle, content, coverImage, author, category, tags, featured } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    const created = db.addArticle({
      title,
      subtitle: subtitle || '',
      content,
      coverImage: coverImage || 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=80',
      author: author || {
        name: 'Redação New Sports',
        role: 'Jornalista Esportivo',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
      },
      category: category || 'Futebol Brasileiro',
      tags: Array.isArray(tags) ? tags : ['Futebol', 'Notícias'],
      featured: Boolean(featured)
    });

    // Broadcast new article event
    pollingEngine.broadcast('new_article', created);

    res.status(201).json(created);
  });

  app.delete('/api/articles/:id', (req: Request, res: Response) => {
    const deleted = db.deleteArticle(req.params.id);
    if (deleted) {
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Article not found' });
    }
  });

  // 8. Quick Notes (Notas Rápidas)
  app.get('/api/notes', (req: Request, res: Response) => {
    const category = req.query.category as string | undefined;
    const notes = db.getQuickNotes(category);
    res.json(notes);
  });

  app.post('/api/notes', (req: Request, res: Response) => {
    const { text, category, imageUrl, authorName } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const created = db.addQuickNote({
      text,
      category: category || 'URGENTE',
      imageUrl: imageUrl || undefined,
      authorName: authorName || 'Redação New Sports'
    });

    // Broadcast new note
    pollingEngine.broadcast('quick_note', created);

    res.status(201).json(created);
  });

  app.delete('/api/notes/:id', (req: Request, res: Response) => {
    const deleted = db.deleteQuickNote(req.params.id);
    if (deleted) {
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Note not found' });
    }
  });

  // 9. Notifications
  app.get('/api/notifications', (req: Request, res: Response) => {
    const notifs = db.getNotifications();
    res.json(notifs);
  });

  app.post('/api/notifications/read/:id', (req: Request, res: Response) => {
    db.markNotificationAsRead(req.params.id);
    res.json({ success: true });
  });

  app.post('/api/notifications/read-all', (req: Request, res: Response) => {
    db.markAllNotificationsAsRead();
    res.json({ success: true });
  });

  // 10. Follows (Matches & Teams)
  app.post('/api/follow/match', (req: Request, res: Response) => {
    const { matchId } = req.body;
    if (!matchId) return res.status(400).json({ error: 'matchId is required' });
    const isNowFollowed = db.toggleFollowMatch(matchId);
    res.json({ matchId, followed: isNowFollowed });
  });

  app.post('/api/follow/team', (req: Request, res: Response) => {
    const { teamName } = req.body;
    if (!teamName) return res.status(400).json({ error: 'teamName is required' });
    const isNowFollowed = db.toggleFollowTeam(teamName);
    res.json({ teamName, followed: isNowFollowed });
  });

  app.get('/api/follow/status', (req: Request, res: Response) => {
    res.json({
      matches: db.getFollowedMatches(),
      teams: db.getFollowedTeams()
    });
  });

  // 11. SSE Real-Time Event Stream
  app.get('/api/events-stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    // Register with polling engine
    pollingEngine.addSseClient(res);

    // Initial greeting packet
    res.write(`event: connected\ndata: ${JSON.stringify({ status: 'connected', time: Date.now() })}\n\n`);

    // Keepalive ping every 25s
    const pingInterval = setInterval(() => {
      res.write(': ping\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(pingInterval);
    });
  });

  // 12. Admin simulation testing endpoints
  app.post('/api/admin/simulate-goal', (req: Request, res: Response) => {
    const { team, opponent, score, scorer, minute } = req.body;
    const notif = pollingEngine.triggerSimulatedGoal(team, opponent, score, scorer, minute);
    res.json({ success: true, notification: notif });
  });

  app.post('/api/admin/simulate-card', (req: Request, res: Response) => {
    const { team, player, isRed, minute } = req.body;
    const notif = pollingEngine.triggerSimulatedCard(team, player, isRed, minute);
    res.json({ success: true, notification: notif });
  });

  app.get('/api/admin/polling-stats', (req: Request, res: Response) => {
    res.json(pollingEngine.getStats());
  });

  // ================= VITE MIDDLEWARE / STATIC ================= //

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[New Sports] Server running on http://localhost:${PORT}`);
  });
}

startServer();
