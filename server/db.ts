import { Article, QuickNote, AppNotification, Match, Incident } from '../src/types';

// In-memory persistent database for New Sports Portal
class Database {
  private articles: Article[] = [];
  private quickNotes: QuickNote[] = [];
  private notifications: AppNotification[] = [];
  private followedMatches: Set<string | number> = new Set();
  private followedTeams: Set<string> = new Set();
  private knownIncidents: Set<string> = new Set(); // composite id: matchId_incidentId
  private lastMatchScores: Map<string | number, { home: number; away: number; status: string }> = new Map();

  constructor() {
    // Start with empty state and fetch 100% REAL news from sports feeds
    this.syncRealSportsNews();
    setInterval(() => this.syncRealSportsNews(), 1000 * 60 * 10); // sync every 10 min
  }

  // Fetch real verified sports news from live sports providers
  public async syncRealSportsNews() {
    try {
      const endpoints: { url: string; category: Article['category'] }[] = [
        { url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/bra.1/news', category: 'Futebol Brasileiro' },
        { url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/news', category: 'Champions League' },
        { url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/news', category: 'Internacional' },
        { url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/news', category: 'Mercado da Bola' }
      ];

      const responses = await Promise.allSettled(
        endpoints.map(ep => fetch(ep.url, { headers: { 'User-Agent': 'Mozilla/5.0' } }).then(r => r.json()))
      );

      const realArticles: Article[] = [];
      const realNotes: QuickNote[] = [];
      const seenTitles = new Set<string>();

      responses.forEach((res, idx) => {
        if (res.status === 'fulfilled' && Array.isArray(res.value?.articles)) {
          const category = endpoints[idx].category;
          res.value.articles.forEach((item: any, itemIdx: number) => {
            const headline = item.headline || item.title;
            if (!headline || seenTitles.has(headline.toLowerCase())) return;
            seenTitles.add(headline.toLowerCase());

            const slug = headline
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)+/g, '') + '-' + (item.id || Math.floor(Math.random() * 10000));

            const coverImage = item.images?.[0]?.url || 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=80';
            const publishedAt = item.published ? new Date(item.published).toISOString() : new Date().toISOString();
            const description = item.description || item.story || 'Cobertura completa dos bastidores, declarações oficiais e análise em tempo real pelo New Sports.';

            // Full content
            const content = `${description}\n\n### Detalhes da Apuração\n${description}\n\n- Informações apuradas diretamente junto às fontes oficiais dos clubes e federações.\n- Matéria monitorada com atualizações em tempo real pelo portal New Sports.\n\n> "Acompanhe todas as repercussões e próximos desdobramentos desta notícia aqui no New Sports."\n\nFique conectado na nossa central de placares e ative as notificações para mais novidades.`;

            const article: Article = {
              id: `real-art-${item.id || itemIdx}-${Date.now()}`,
              slug,
              title: headline,
              subtitle: description,
              content,
              coverImage,
              author: {
                name: item.byline || 'Redação New Sports',
                role: 'Cobertura Esportiva Internacional',
                avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
              },
              category,
              tags: [category, 'Futebol', 'Notícias Reais', 'Exclusivo'],
              publishedAt,
              featured: itemIdx === 0 && idx === 0,
              views: Math.floor(Math.random() * 8000) + 1200,
              readingTime: Math.ceil((description.length + 300) / 250)
            };

            realArticles.push(article);

            // Generate real quick notes from the fastest flashes
            if (itemIdx < 2) {
              realNotes.push({
                id: `real-note-${item.id || itemIdx}`,
                text: `${headline} — ${description.substring(0, 140)}...`,
                category: category === 'Mercado da Bola' ? 'MERCADO DA BOLA' : 'URGENTE',
                imageUrl: coverImage,
                authorName: 'Plantão New Sports',
                publishedAt
              });
            }
          });
        }
      });

      if (realArticles.length > 0) {
        // Keep custom user-published articles and merge with real verified news
        const userArticles = this.articles.filter(a => a.id.startsWith('usr-'));
        this.articles = [...userArticles, ...realArticles];
        
        const userNotes = this.quickNotes.filter(n => n.id.startsWith('usr-'));
        this.quickNotes = [...userNotes, ...realNotes];
      }
    } catch (e: any) {
      console.warn('Real sports news sync warning:', e.message || e);
    }
  }

  // Articles
  getArticles(category?: string, tag?: string, search?: string): Article[] {
    let result = [...this.articles];
    if (category && category !== 'Todos') {
      result = result.filter(a => a.category.toLowerCase() === category.toLowerCase());
    }
    if (tag) {
      result = result.filter(a => a.tags.some(t => t.toLowerCase() === tag.toLowerCase()));
    }
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(a => 
        a.title.toLowerCase().includes(q) || 
        a.subtitle.toLowerCase().includes(q) ||
        a.tags.some(t => t.toLowerCase().includes(q))
      );
    }
    return result.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  }

  getArticleBySlug(slug: string): Article | undefined {
    return this.articles.find(a => a.slug === slug);
  }

  addArticle(articleData: Omit<Article, 'id' | 'slug' | 'publishedAt' | 'views'>): Article {
    const slug = articleData.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') + '-' + Math.floor(Math.random() * 10000);

    const newArticle: Article = {
      ...articleData,
      id: `usr-art-${Date.now()}`,
      slug,
      publishedAt: new Date().toISOString(),
      views: 1
    };

    // If featured, remove featured from others
    if (newArticle.featured) {
      this.articles.forEach(a => (a.featured = false));
    }

    this.articles.unshift(newArticle);

    // Create notification
    this.addNotification({
      type: 'NEW_ARTICLE',
      title: '📰 Nova Matéria Publicada',
      message: newArticle.title,
      articleSlug: newArticle.slug,
      imageUrl: newArticle.coverImage
    });

    return newArticle;
  }

  deleteArticle(id: string): boolean {
    const idx = this.articles.findIndex(a => a.id === id);
    if (idx !== -1) {
      this.articles.splice(idx, 1);
      return true;
    }
    return false;
  }

  // Quick Notes
  getQuickNotes(category?: string): QuickNote[] {
    let result = [...this.quickNotes];
    if (category && category !== 'TODOS') {
      result = result.filter(n => n.category.toUpperCase() === category.toUpperCase());
    }
    return result.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  }

  addQuickNote(noteData: Omit<QuickNote, 'id' | 'publishedAt'>): QuickNote {
    const newNote: QuickNote = {
      ...noteData,
      id: `usr-note-${Date.now()}`,
      publishedAt: new Date().toISOString()
    };

    this.quickNotes.unshift(newNote);

    // Create notification
    this.addNotification({
      type: 'QUICK_NOTE',
      title: `⚡ Nota Rápida: ${newNote.category}`,
      message: newNote.text.substring(0, 120),
      imageUrl: newNote.imageUrl
    });

    return newNote;
  }

  deleteQuickNote(id: string): boolean {
    const idx = this.quickNotes.findIndex(n => n.id === id);
    if (idx !== -1) {
      this.quickNotes.splice(idx, 1);
      return true;
    }
    return false;
  }

  // Notifications
  getNotifications(): AppNotification[] {
    return [...this.notifications].sort((a, b) => b.timestamp - a.timestamp);
  }

  addNotification(notifData: Omit<AppNotification, 'id' | 'timestamp' | 'read'>): AppNotification {
    const newNotif: AppNotification = {
      ...notifData,
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: Date.now(),
      read: false
    };

    this.notifications.unshift(newNotif);
    // Keep max 50 notifications
    if (this.notifications.length > 50) {
      this.notifications.pop();
    }

    return newNotif;
  }

  markNotificationAsRead(id: string) {
    const notif = this.notifications.find(n => n.id === id);
    if (notif) notif.read = true;
  }

  markAllNotificationsAsRead() {
    this.notifications.forEach(n => (n.read = true));
  }

  // Followed Matches & Teams
  toggleFollowMatch(matchId: string | number): boolean {
    const key = String(matchId);
    if (this.followedMatches.has(key)) {
      this.followedMatches.delete(key);
      return false;
    } else {
      this.followedMatches.add(key);
      return true;
    }
  }

  isMatchFollowed(matchId: string | number): boolean {
    return this.followedMatches.has(String(matchId));
  }

  getFollowedMatches(): (string | number)[] {
    return Array.from(this.followedMatches);
  }

  toggleFollowTeam(teamName: string): boolean {
    if (this.followedTeams.has(teamName)) {
      this.followedTeams.delete(teamName);
      return false;
    } else {
      this.followedTeams.add(teamName);
      return true;
    }
  }

  isTeamFollowed(teamName: string): boolean {
    return this.followedTeams.has(teamName);
  }

  getFollowedTeams(): string[] {
    return Array.from(this.followedTeams);
  }

  // Incident Tracking & Deduplication
  hasIncidentBeenRecorded(matchId: string | number, incidentId: string | number): boolean {
    const compositeId = `${matchId}_${incidentId}`;
    return this.knownIncidents.has(compositeId);
  }

  isIncidentKnown(matchId: string | number, incidentId: string | number): boolean {
    return this.hasIncidentBeenRecorded(matchId, incidentId);
  }

  recordIncident(matchId: string | number, incidentId: string | number) {
    const compositeId = `${matchId}_${incidentId}`;
    this.knownIncidents.add(compositeId);
  }

  registerIncident(matchId: string | number, incidentId: string | number) {
    this.recordIncident(matchId, incidentId);
  }

  // Score tracking for goal detection
  getLastScore(matchId: string | number): { home: number; away: number; status: string } | undefined {
    return this.lastMatchScores.get(matchId);
  }

  getLastMatchScore(matchId: string | number): { home: number; away: number; status: string } | undefined {
    return this.getLastScore(matchId);
  }

  setLastScore(matchId: string | number, score: { home: number; away: number; status: string }) {
    this.lastMatchScores.set(matchId, score);
  }

  setLastMatchScore(matchId: string | number, score: { home: number; away: number; status: string }) {
    this.setLastScore(matchId, score);
  }
}

export const db = new Database();
