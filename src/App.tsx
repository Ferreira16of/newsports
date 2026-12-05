import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Bell, CalendarDays, ChevronRight, CircleDot, Clock3, Menu, Newspaper, Radio, Search, ShieldCheck, Trophy, X } from 'lucide-react';
import type { Article, AppNotification, Match, QuickNote } from './types';

type Page = 'home' | 'news' | 'notes' | 'live' | 'calendar' | 'article' | 'match' | 'admin';
const today = () => new Date().toLocaleDateString('en-CA');
const dateLabel = (value: string) => new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
const timeLabel = (value?: string) => value ? new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(value)) : '';
const request = async <T,>(url: string, options?: RequestInit): Promise<T> => {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`Falha na solicitação (${response.status})`);
  return response.json() as Promise<T>;
};
const slugFromPath = () => location.pathname.split('/').filter(Boolean).at(-1) || '';

export default function App() {
  const [path, setPath] = useState(location.pathname);
  const [live, setLive] = useState<Match[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [calendarDate, setCalendarDate] = useState(today());
  const [calendarMatches, setCalendarMatches] = useState<Match[]>([]);
  const [article, setArticle] = useState<Article | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);

  const navigate = useCallback((url: string) => {
    history.pushState({}, '', url);
    setPath(location.pathname);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  useEffect(() => {
    const onPop = () => setPath(location.pathname);
    const onClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement).closest('a[data-route]') as HTMLAnchorElement | null;
      if (!target || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); navigate(target.href);
    };
    window.addEventListener('popstate', onPop);
    document.addEventListener('click', onClick);
    return () => { window.removeEventListener('popstate', onPop); document.removeEventListener('click', onClick); };
  }, [navigate]);

  const loadPortal = useCallback(async () => {
    setLoading(true);
    try {
      const [news, quickNotes, currentLive, alerts] = await Promise.all([
        request<Article[]>('/api/articles'), request<QuickNote[]>('/api/notes'), request<Match[]>('/api/live'), request<AppNotification[]>('/api/notifications'),
      ]);
      setArticles(news); setNotes(quickNotes); setLive(currentLive); setNotifications(alerts); setError('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os dados.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void loadPortal(); const timer = window.setInterval(() => void loadPortal(), 30000); return () => clearInterval(timer); }, [loadPortal]);
  useEffect(() => {
    const stream = new EventSource('/api/events-stream');
    stream.addEventListener('live_update', (event) => { try { setLive((JSON.parse((event as MessageEvent).data) as { matches: Match[] }).matches); } catch { /* Ignore malformed upstream payloads. */ } });
    stream.addEventListener('notification', (event) => { try { setNotifications((items) => [JSON.parse((event as MessageEvent).data) as AppNotification, ...items].slice(0, 50)); } catch { /* Ignore malformed events. */ } });
    stream.addEventListener('new_article', () => { void request<Article[]>('/api/articles').then(setArticles).catch(() => undefined); });
    stream.addEventListener('quick_note', () => { void request<QuickNote[]>('/api/notes').then(setNotes).catch(() => undefined); });
    return () => stream.close();
  }, []);

  const page: Page = path === '/' ? 'home' : path.startsWith('/noticias/') ? 'article' : path === '/noticias' ? 'news' : path === '/notas' ? 'notes' : path === '/ao-vivo' ? 'live' : path === '/calendario' ? 'calendar' : path.startsWith('/jogo/') ? 'match' : path === '/admin' ? 'admin' : 'home';
  const fetchCalendar = useCallback(async (date: string) => {
    setCalendarDate(date);
    try { setCalendarMatches(await request<Match[]>(`/api/calendar?date=${encodeURIComponent(date)}`)); setError(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Calendário indisponível.'); setCalendarMatches([]); }
  }, []);
  useEffect(() => { if (page === 'calendar') void fetchCalendar(calendarDate); }, [page, calendarDate, fetchCalendar]);
  useEffect(() => {
    const itemSlug = slugFromPath();
    if (page === 'article' && itemSlug) void request<Article>(`/api/articles/${encodeURIComponent(itemSlug)}`).then(setArticle).catch(() => setArticle(null));
    if (page === 'match' && itemSlug) void request<Match>(`/api/match/${encodeURIComponent(itemSlug)}`).then(setMatch).catch(() => setMatch(null));
  }, [path, page]);

  const filteredArticles = useMemo(() => articles.filter((item) => `${item.title} ${item.subtitle} ${item.category}`.toLowerCase().includes(search.toLowerCase())), [articles, search]);
  const featured = articles.find((item) => item.featured) || articles[0];
  const enableNotifications = async () => {
    if (!('Notification' in window)) { setError('Este navegador não oferece notificações.'); return; }
    const result = await Notification.requestPermission();
    setPushEnabled(result === 'granted');
    if (result === 'granted') new Notification('New Sports', { body: 'Notificações ativadas enquanto o portal estiver aberto.' });
  };
  const previousDay = () => { const d = new Date(`${calendarDate}T12:00:00`); d.setDate(d.getDate() - 1); void fetchCalendar(d.toLocaleDateString('en-CA')); };
  const nextDay = () => { const d = new Date(`${calendarDate}T12:00:00`); d.setDate(d.getDate() + 1); void fetchCalendar(d.toLocaleDateString('en-CA')); };

  return <div className="portal">
    <div className="topline"><div className="wrap"><b>NEW SPORTS · CENTRAL ESPORTIVA</b><span>{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(new Date())}</span></div></div>
    <header className="site-header"><div className="wrap header-inner">
      <a className="brand" href="/" data-route aria-label="New Sports, início"><img src="/logo.png" alt=""/><b>NEW <span>SPORTS</span><small>NOTÍCIA É JOGO SÉRIO</small></b></a>
      <button className="icon-button menu-toggle" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X/> : <Menu/>}</button>
      <nav className={`main-nav ${menuOpen ? 'open' : ''}`} aria-label="Navegação principal">
        {([['/', 'Início'], ['/noticias', 'Notícias'], ['/notas', 'Notas'], ['/ao-vivo', 'Ao vivo'], ['/calendario', 'Calendário']] as const).map(([url, label]) => <a key={url} href={url} data-route className={`${path === url ? 'active' : ''} ${url === '/ao-vivo' ? 'nav-live' : ''}`}>{label}</a>)}
      </nav>
      <button className="notify-button" onClick={() => void enableNotifications()} title="Ativar notificações"><Bell size={16}/><span>{pushEnabled ? 'Alertas ativos' : 'Ativar alertas'}</span></button>
    </div></header>
    <div className="live-strip"><div className="wrap live-strip-inner"><b><i/> NO RADAR</b>{live.slice(0, 3).map((item) => <a key={item.id} href={`/jogo/${item.id}`} data-route>{item.homeTeam.name}<strong>{item.homeScore.current ?? 0}–{item.awayScore.current ?? 0}</strong>{item.awayTeam.name}</a>)}<a href="/ao-vivo" data-route>Todos os jogos <ChevronRight size={13}/></a></div></div>
    <main className="wrap page-content">
      {error && <div className="inline-alert" role="status">{error} <button onClick={() => void loadPortal()}>Tentar novamente</button></div>}
      {page === 'home' && <>
        <div className="edition-line"><span><b>EDIÇÃO DIGITAL</b> · JORNALISMO ESPORTIVO</span><span>AO VIVO <b>{live.length} PARTIDAS</b></span></div>
        <section className="lead-grid"><div className="lead-empty" style={featured?.coverImage ? { backgroundImage: `linear-gradient(90deg,rgba(7,13,10,.94),rgba(7,13,10,.28)),url("${featured.coverImage.replaceAll('"', '')}")` : undefined}>
          <span className="eyebrow">{featured?.category || 'ESPORTE EM PRIMEIRO LUGAR'}</span><h1>{featured?.title || <>O esporte<br/><em>não para.</em></>}</h1><p>{featured?.subtitle || 'Acompanhe notícias, análise e futebol ao vivo com a cobertura da redação New Sports.'}</p>
          {featured && <a className="button-primary" href={`/noticias/${featured.slug}`} data-route>LER DESTAQUE <ArrowRight size={15}/></a>}
        </div><aside className="top-stories"><div className="aside-title"><Newspaper size={15}/> ÚLTIMAS NOTÍCIAS</div>{articles.filter((item) => item.id !== featured?.id).slice(0, 4).map((item, index) => <a className="side-story" href={`/noticias/${item.slug}`} data-route key={item.id}><b>{String(index + 1).padStart(2, '0')}</b><span><small>{item.category} · {timeLabel(item.publishedAt)}</small><strong>{item.title}</strong></span><ChevronRight size={15}/></a>)}{!articles.length && <p>{loading ? 'Carregando as notícias…' : 'As próximas notícias entram aqui.'}</p>}<a className="text-link" href="/noticias" data-route>VER TODAS AS NOTÍCIAS <ArrowRight size={14}/></a></aside></section>
        <section className="content-section"><div className="section-heading"><div><span className="eyebrow">DA REDAÇÃO</span><h2>EM DESTAQUE</h2></div><a className="text-link" href="/noticias" data-route>MAIS NOTÍCIAS <ArrowRight size={14}/></a></div><div className="article-grid">{articles.filter((item) => item.id !== featured?.id).slice(0, 3).map((item) => <ArticleCard key={item.id} item={item} navigate={navigate}/>) }{!articles.length && <EmptyState text="As matérias publicadas pela redação aparecerão aqui."/>}</div></section>
        <section className="notes-section"><div><span className="eyebrow">GIRO RÁPIDO</span><h2>NOTAS<br/><em>DO JOGO</em></h2><p>Informação curta, direto ao ponto.</p><a className="text-link" href="/notas" data-route>MAIS NOTAS <ArrowRight size={14}/></a></div><div>{notes.slice(0, 4).map((note) => <div className="note-item" key={note.id}><b>↗</b><span><small>{note.category} · {timeLabel(note.publishedAt)}</small><p>{note.text}</p></span></div>)}{!notes.length && <EmptyState text="Sem notas recentes. Volte em instantes."/>}</div></section>
        <LiveSection matches={live} navigate={navigate}/>
      </>}
      {page === 'news' && <><PageIntro eyebrow="REPORTAGEM E ANÁLISE" title="ÚLTIMAS NOTÍCIAS" text="O que acontece dentro e fora de campo, com contexto e informação."/><label className="search-field"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar notícia, time ou competição"/></label><div className="article-grid listing-grid">{filteredArticles.map((item) => <ArticleCard key={item.id} item={item} navigate={navigate}/>) }{!filteredArticles.length && <EmptyState text={loading ? 'Carregando notícias…' : 'Nenhuma notícia encontrada.'}/>}</div></>}
      {page === 'notes' && <><PageIntro eyebrow="PLANTÃO NEW SPORTS" title="NOTAS RÁPIDAS" text="Os flashes do esporte, atualizados pela redação."/><div className="notes-feed">{notes.map((note) => <article className="feed-note" key={note.id}>{note.imageUrl && <img src={note.imageUrl} alt="" loading="lazy"/>}<div><small>{note.category} · {timeLabel(note.publishedAt)}</small><p>{note.text}</p><small>Por {note.authorName}</small></div></article>)}{!notes.length && <EmptyState text={loading ? 'Carregando notas…' : 'Ainda não há notas publicadas.'}/>}</div></>}
      {page === 'live' && <><PageIntro eyebrow="PLACARES EM TEMPO REAL" title="FUTEBOL AO VIVO" text="Acompanhe os jogos em andamento. O placar é atualizado pelo servidor."/><LiveSection matches={live} navigate={navigate}/></>}
      {page === 'calendar' && <><PageIntro eyebrow="AGENDA DO FUTEBOL" title="CALENDÁRIO" text="Escolha uma data e consulte os eventos de futebol disponíveis na fonte de dados."/><div className="calendar-toolbar"><button onClick={previousDay} aria-label="Dia anterior"><ArrowLeft size={16}/></button><button onClick={() => void fetchCalendar(today())}>Hoje</button><button onClick={() => { const d = new Date(`${today()}T12:00:00`); d.setDate(d.getDate() + 1); void fetchCalendar(d.toLocaleDateString('en-CA')); }}>Amanhã</button><button onClick={nextDay} aria-label="Próximo dia"><ArrowRight size={16}/></button><label>Escolher data <input type="date" value={calendarDate} onChange={(e) => void fetchCalendar(e.target.value)}/></label></div><div className="calendar-date"><CalendarDays/><h2>{dateLabel(calendarDate)}</h2></div><div className="match-grid">{calendarMatches.map((item) => <MatchCard key={item.id} item={item} navigate={navigate}/>) }{!calendarMatches.length && <EmptyState text="Nenhuma partida disponível para esta data."/>}</div></>}
      {page === 'article' && <ArticleDetail item={article} loading={loading} navigate={navigate}/>}
      {page === 'match' && <MatchDetail item={match} live={live} navigate={navigate}/>}
      {page === 'admin' && <AdminPage reload={loadPortal}/>}
    </main>
    <footer className="site-footer"><div className="wrap footer-inner"><a className="brand" href="/" data-route><img src="/logo.png" alt=""/><b>NEW <span>SPORTS</span><small>NOTÍCIA É JOGO SÉRIO</small></b></a><p>Jornalismo esportivo com o jogo no centro.</p><nav><a href="/noticias" data-route>Notícias</a><a href="/ao-vivo" data-route>Ao vivo</a><a href="/calendario" data-route>Calendário</a><a href="/admin" data-route>Redação</a></nav><small>© {new Date().getFullYear()} New Sports. Conteúdo esportivo independente.</small></div></footer>
    {notifications.length > 0 && <div className="notification-dot" aria-label={`${notifications.filter((item) => !item.read).length} notificações`}><Bell size={16}/><span>{notifications.filter((item) => !item.read).length}</span></div>}
  </div>;
}

function PageIntro({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) { return <header className="page-intro"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{text}</p></header>; }
function EmptyState({ text }: { text: string }) { return <div className="empty-state"><CircleDot size={21}/><span>{text}</span></div>; }
function ArticleCard({ item, navigate }: { item: Article; navigate: (url: string) => void }) { return <a className="article-card" href={`/noticias/${item.slug}`} data-route onClick={(e) => { if (e.metaKey) return; e.preventDefault(); navigate(`/noticias/${item.slug}`); }}><div className="article-image">{item.coverImage && <img src={item.coverImage} alt="" loading="lazy"/>}<span className="category-tag">{item.category}</span></div><div className="article-copy"><small>{timeLabel(item.publishedAt)} · {item.author?.name || 'Redação'}</small><h3>{item.title}</h3><p>{item.subtitle}</p><span className="read-more">LER MATÉRIA <ArrowRight size={13}/></span></div></a>; }
function LiveSection({ matches, navigate }: { matches: Match[]; navigate: (url: string) => void }) { return <section className="content-section"><div className="section-heading"><div><span className="eyebrow">PLACAR EM TEMPO REAL</span><h2>FUTEBOL AO VIVO</h2></div><a className="text-link" href="/ao-vivo" data-route>VER TODOS <ArrowRight size={14}/></a></div><div className="match-grid">{matches.slice(0, 6).map((item) => <MatchCard key={item.id} item={item} navigate={navigate}/>) }{!matches.length && <EmptyState text="Nenhuma partida ao vivo neste momento. Confira o calendário para ver a próxima rodada."/>}</div></section>; }
function MatchCard({ item, navigate }: { item: Match; navigate: (url: string) => void }) { return <a className="match-row" href={`/jogo/${item.id}`} data-route onClick={(e) => { e.preventDefault(); navigate(`/jogo/${item.id}`); }}><span className="match-league"><Trophy size={13}/>{item.tournament?.name || 'Futebol'}<span className={`match-status ${item.status === 'inprogress' || item.status.includes('half') ? 'live-status' : ''}`}>{item.statusText}</span></span><span className="match-score"><span className="match-team"><TeamLogo team={item.homeTeam}/><b>{item.homeTeam.name}</b></span><strong>{item.homeScore.current ?? '–'}<small> : </small>{item.awayScore.current ?? '–'}</strong><span className="match-team away"><b>{item.awayTeam.name}</b><TeamLogo team={item.awayTeam}/></span></span><span className="match-foot"><span>{item.minute || (item.startTimestamp ? timeLabel(new Date(item.startTimestamp * 1000).toISOString()) : 'Horário a confirmar')}</span><span>DETALHES <ChevronRight size={12}/></span></span></a>; }
function TeamLogo({ team }: { team: Match['homeTeam'] }) { return team.logo ? <img src={team.logo} alt="" loading="lazy"/> : <span className="team-placeholder"><Trophy size={12}/></span>; }
function ArticleDetail({ item, loading, navigate }: { item: Article | null; loading: boolean; navigate: (url: string) => void }) { if (!item) return <EmptyState text={loading ? 'Carregando matéria…' : 'Matéria não encontrada.'}/>; return <article className="article-detail"><a className="text-link" href="/noticias" data-route onClick={(e) => { e.preventDefault(); navigate('/noticias'); }}><ArrowLeft size={14}/> TODAS AS NOTÍCIAS</a><header className="article-detail-head"><span className="eyebrow">{item.category}</span><h1>{item.title}</h1><p>{item.subtitle}</p><small>Por {item.author?.name || 'Redação New Sports'} · {timeLabel(item.publishedAt)}</small></header>{item.coverImage && <img className="detail-cover" src={item.coverImage} alt=""/>}<div className="article-body">{item.content.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}<div className="tag-row">{item.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div></div></article>; }
function MatchDetail({ item, live, navigate }: { item: Match | null; live: Match[]; navigate: (url: string) => void }) { const match = live.find((m) => String(m.id) === slugFromPath()) || item; const [events, setEvents] = useState<Match['incidents']>([]); useEffect(() => { if (match) void request<Match['incidents']>(`/api/match/${encodeURIComponent(String(match.id))}/incidents`).then(setEvents).catch(() => setEvents([])); }, [match?.id]); if (!match) return <EmptyState text="Partida indisponível ou não encontrada."/>; return <><PageIntro eyebrow={match.tournament?.name || 'FUTEBOL'} title="CENTRAL DO JOGO" text={match.statusText}/><section className="match-hero"><span>{match.statusText} {match.minute ? `· ${match.minute}` : ''}</span><div className="match-hero-score"><div><TeamLogo team={match.homeTeam}/><h2>{match.homeTeam.name}</h2></div><strong>{match.homeScore.current ?? '–'} : {match.awayScore.current ?? '–'}</strong><div><TeamLogo team={match.awayTeam}/><h2>{match.awayTeam.name}</h2></div></div><p>{match.tournament?.name}</p><button className="button-primary" onClick={() => void request('/api/follow/match', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ matchId: match.id }) })}>♧ ACOMPANHAR PARTIDA</button></section><section className="content-section"><div className="section-heading"><div><span className="eyebrow">LANCE A LANCE</span><h2>EVENTOS DA PARTIDA</h2></div></div><div className="incident-list">{events?.map((event) => <div className="incident" key={event.id}><b>{event.time}'</b><span>{event.type === 'goal' ? '⚽' : event.type === 'yellowCard' ? '🟨' : event.type === 'redCard' || event.type === 'yellowRedCard' ? '🟥' : event.type === 'substitution' ? '🔄' : '•'}</span><p>{event.player?.name || event.playerIn?.name || event.text || 'Evento da partida'}</p>{event.playerOut && <small>Sai: {event.playerOut.name}</small>}</div>)}{!events?.length && <EmptyState text="Os eventos desta partida ainda não estão disponíveis."/>}</div></section><button className="button-secondary" onClick={() => navigate('/ao-vivo')}>Voltar aos jogos</button></>; }
function AdminPage({ reload }: { reload: () => Promise<void> }) { const [token, setToken] = useState(sessionStorage.getItem('ns-admin-token') || ''); const [authorized, setAuthorized] = useState(false); const [title, setTitle] = useState(''); const [subtitle, setSubtitle] = useState(''); const [content, setContent] = useState(''); const [category, setCategory] = useState('Futebol Brasileiro'); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false); const login = async (event: React.FormEvent) => { event.preventDefault(); try { await request('/api/admin/auth', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: '{}' }); sessionStorage.setItem('ns-admin-token', token); setAuthorized(true); setMessage('Acesso autorizado.'); } catch { setMessage('Acesso negado: verifique a chave administrativa.'); } }; const publish = async (event: React.FormEvent) => { event.preventDefault(); setBusy(true); try { await request('/api/articles', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ title, subtitle, content, category, tags: [], featured: false }) }); setTitle(''); setSubtitle(''); setContent(''); setMessage('Matéria publicada.'); await reload(); } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Falha ao publicar.'); } finally { setBusy(false); } }; return <><PageIntro eyebrow="REDAÇÃO NEW SPORTS" title="PAINEL EDITORIAL" text="Área restrita para publicação de matérias."/>{!authorized ? <form className="editor-form" onSubmit={login}><label>Chave administrativa<input type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="current-password" required/></label><button className="button-primary"><ShieldCheck size={15}/> VALIDAR ACESSO</button>{message && <p role="status">{message}</p>}</form> : <form className="editor-form" onSubmit={publish}><label>Título<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={180} required/></label><label>Subtítulo<input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={300}/></label><label>Categoria<select value={category} onChange={(e) => setCategory(e.target.value)}><option>Futebol Brasileiro</option><option>Internacional</option><option>Mercado da Bola</option><option>Champions League</option><option>Libertadores</option><option>Seleção</option><option>Geral</option></select></label><label>Texto da matéria<textarea value={content} onChange={(e) => setContent(e.target.value)} rows={12} maxLength={30000} required/></label><button className="button-primary" disabled={busy}>{busy ? 'PUBLICANDO…' : 'PUBLICAR MATÉRIA'}</button>{message && <p role="status">{message}</p>}<button type="button" className="button-secondary" onClick={() => { sessionStorage.removeItem('ns-admin-token'); setAuthorized(false); setToken(''); }}>Sair do painel</button></form>}</>; }
