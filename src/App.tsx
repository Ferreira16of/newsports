import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, Bell, CalendarDays, ChevronLeft, ChevronRight, Menu, Newspaper, Radio, RefreshCw, Search, Trophy, X, Zap } from 'lucide-react';
import type { Article, Incident, Match, QuickNote } from './types';

type Route = { page: 'home' | 'news' | 'article' | 'notes' | 'live' | 'calendar' | 'match' | 'admin'; value?: string };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function routeFromPath(path: string): Route {
  if (path.startsWith('/noticias/')) return { page: 'article', value: decodeURIComponent(path.slice(10)) };
  if (path === '/noticias') return { page: 'news' };
  if (path === '/notas') return { page: 'notes' };
  if (path === '/ao-vivo') return { page: 'live' };
  if (path === '/calendario') return { page: 'calendar' };
  if (path.startsWith('/jogo/')) return { page: 'match', value: path.slice(6) };
  if (path === '/admin') return { page: 'admin' };
  return { page: 'home' };
}
async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`Falha ao carregar dados (${response.status}).`);
  return response.json() as Promise<T>;
}
const formatDate = (value?: string | number) => value ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(typeof value === 'number' ? new Date(value * 1000) : new Date(value)) : 'Agora';
const score = (m: Match) => `${m.homeScore?.current ?? '–'} x ${m.awayScore?.current ?? '–'}`;
const isLive = (m: Match) => ['inprogress', '1st_half', 'halftime', '2nd_half', 'extratime', 'penalties'].includes(m.status);
function Brand() { return <a className="brand" href="/" aria-label="New Sports — início"><img src="/logo.png" alt="" /><span><b>NEW <span>SPORTS</span></b><small>O JOGO ACONTECE AQUI</small></span></a>; }
function MatchCard({ match }: { match: Match }) {
  return <a className="match-row" href={`/jogo/${encodeURIComponent(String(match.id))}`}><span className="match-league"><Trophy size={13} />{match.tournament?.name || 'Futebol'}<b className={`match-status ${isLive(match) ? 'live-status' : ''}`}>{isLive(match) ? match.minute || 'AO VIVO' : match.statusText || 'Agendado'}</b></span><span className="match-score"><span className="match-team"><img src={match.homeTeam?.logo || ''} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} /><b>{match.homeTeam?.shortName || match.homeTeam?.name}</b></span><strong>{score(match)}</strong><span className="match-team away"><b>{match.awayTeam?.shortName || match.awayTeam?.name}</b><img src={match.awayTeam?.logo || ''} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} /></span></span><span className="match-foot"><span>{formatDate(match.startTimestamp)}</span><span>Detalhes <ArrowRight size={12} /></span></span></a>;
}
function ArticleCard({ article, featured = false }: { article: Article; featured?: boolean }) {
  return <a className={`article-card ${featured ? 'featured-card' : ''}`} href={`/noticias/${encodeURIComponent(article.slug)}`}><div className="article-image">{article.coverImage && <img loading="lazy" src={article.coverImage} alt="" />}<span className="category-tag">{article.category}</span></div><div className="article-copy"><small>{formatDate(article.publishedAt)}</small><h3>{article.title}</h3><p>{article.subtitle}</p><span className="read-more">Ler matéria <ArrowRight size={13} /></span></div></a>;
}
function Empty({ children }: { children: string }) { return <div className="empty-state"><b>NS</b><span>{children}</span></div>; }

export default function App() {
  const [route, setRoute] = useState<Route>(() => routeFromPath(window.location.pathname));
  const [articles, setArticles] = useState<Article[]>([]);
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [live, setLive] = useState<Match[]>([]);
  const [calendar, setCalendar] = useState<Match[]>([]);
  const [selectedDate, setSelectedDate] = useState(today());
  const [article, setArticle] = useState<Article | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = useCallback(() => setRefreshKey(k => k + 1), []);

  useEffect(() => {
    const onPop = () => { setRoute(routeFromPath(window.location.pathname)); setMenuOpen(false); };
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest('a');
      if (!anchor || anchor.target || anchor.origin !== window.location.origin || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const url = new URL(anchor.href);
      if (!url.pathname.startsWith('/') || url.pathname.startsWith('/api/')) return;
      event.preventDefault(); window.history.pushState({}, '', url.pathname + url.search); setRoute(routeFromPath(url.pathname)); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPop); document.addEventListener('click', onClick);
    return () => { window.removeEventListener('popstate', onPop); document.removeEventListener('click', onClick); };
  }, []);

  useEffect(() => {
    let active = true; setLoading(true); setError('');
    const load = async () => {
      try {
        if (route.page === 'home' || route.page === 'news') {
          const [a, n, l] = await Promise.all([getJson<Article[]>('/api/articles'), getJson<QuickNote[]>('/api/notes'), getJson<Match[]>('/api/live')]);
          if (active) { setArticles(a); setNotes(n); setLive(l); }
        } else if (route.page === 'notes') { const data = await getJson<QuickNote[]>('/api/notes'); if (active) setNotes(data); }
        else if (route.page === 'live') { const data = await getJson<Match[]>('/api/live'); if (active) setLive(data); }
        else if (route.page === 'calendar') { const data = await getJson<Match[]>(`/api/calendar?date=${encodeURIComponent(selectedDate)}`); if (active) setCalendar(data); }
        else if (route.page === 'article' && route.value) { const data = await getJson<Article>(`/api/articles/${encodeURIComponent(route.value)}`); if (active) setArticle(data); }
        else if (route.page === 'match' && route.value) {
          const [m, i] = await Promise.all([getJson<Match>(`/api/match/${encodeURIComponent(route.value)}`), getJson<Incident[]>(`/api/match/${encodeURIComponent(route.value)}/incidents`)]);
          if (active) { setMatch(m); setIncidents(i); }
        } else if (route.page === 'admin') { const [a, n] = await Promise.all([getJson<Article[]>('/api/articles'), getJson<QuickNote[]>('/api/notes')]); if (active) { setArticles(a); setNotes(n); } }
      } catch (e) { if (active) setError(e instanceof Error ? e.message : 'Não foi possível carregar os dados.'); }
      finally { if (active) setLoading(false); }
    };
    void load(); return () => { active = false; };
  }, [route, selectedDate, refreshKey]);

  useEffect(() => {
    if (route.page !== 'home' && route.page !== 'live' && route.page !== 'match') return;
    const timer = window.setInterval(() => setRefreshKey(k => k + 1), 15000);
    return () => window.clearInterval(timer);
  }, [route.page]);

  const filteredArticles = useMemo(() => articles.filter(a => `${a.title} ${a.subtitle} ${a.category}`.toLowerCase().includes(query.toLowerCase())), [articles, query]);
  const hero = articles.find(a => a.featured) || articles[0];
  const changeDay = (offset: number) => { const d = new Date(`${selectedDate}T12:00:00`); d.setDate(d.getDate() + offset); setSelectedDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); };

  async function publishArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); const payload = Object.fromEntries(form.entries());
    try { const res = await fetch('/api/articles', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...payload, author: { name: payload.author || 'Redação New Sports', role: 'Jornalista esportivo' }, tags: String(payload.tags || '').split(',').map(s => s.trim()).filter(Boolean), featured: form.has('featured') }) }); if (!res.ok) throw new Error((await res.json()).error || 'Erro ao publicar.'); event.currentTarget.reset(); setError('Matéria publicada.'); refresh(); } catch (e) { setError(e instanceof Error ? e.message : 'Erro ao publicar.'); }
  }
  async function publishNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); const payload = Object.fromEntries(form.entries());
    try { const res = await fetch('/api/notes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: payload.text, category: payload.category, imageUrl: payload.imageUrl, authorName: payload.authorName || 'Redação New Sports' }) }); if (!res.ok) throw new Error((await res.json()).error || 'Erro ao publicar nota.'); event.currentTarget.reset(); setError('Nota publicada.'); refresh(); } catch (e) { setError(e instanceof Error ? e.message : 'Erro ao publicar nota.'); }
  }
  async function followMatch() { if (!match) return; try { await fetch('/api/follow/match', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ matchId: match.id }) }); refresh(); } catch { setError('Não foi possível acompanhar a partida.'); } }

  return <>
    <div className="topline"><div className="wrap"><b>NEW SPORTS · PLANTÃO ESPORTIVO</b><span>Informação, emoção e jogo em tempo real</span></div></div>
    <header className="site-header"><div className="wrap header-inner"><Brand /><button className="icon-button menu-toggle" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} onClick={() => setMenuOpen(v => !v)}>{menuOpen ? <X size={19} /> : <Menu size={19} />}</button><nav className={`main-nav ${menuOpen ? 'open' : ''}`} aria-label="Navegação principal"><a className={route.page === 'home' ? 'active' : ''} href="/">Início</a><a className={route.page === 'news' || route.page === 'article' ? 'active' : ''} href="/noticias">Notícias</a><a className={route.page === 'notes' ? 'active' : ''} href="/notas">Notas</a><a className={`nav-live ${route.page === 'live' ? 'active' : ''}`} href="/ao-vivo">Ao vivo</a><a className={route.page === 'calendar' ? 'active' : ''} href="/calendario">Calendário</a></nav><a className="notify-button" href="/admin"><Newspaper size={16} /> Redação</a></div></header>
    {live.length > 0 && <div className="live-strip"><div className="wrap live-strip-inner"><b><i /> AO VIVO</b>{live.slice(0, 4).map(m => <a key={m.id} href={`/jogo/${m.id}`}>{m.homeTeam.name}<strong>{score(m)}</strong>{m.awayTeam.name}</a>)}<a href="/ao-vivo">Todos os jogos <ArrowRight size={13} /></a></div></div>}
    <main className="wrap page-content">
      {error && <p className="inline-alert" role="status">{error}</p>}
      {route.page === 'home' && <>
        <div className="edition-line"><span><b>EDIÇÃO DIGITAL</b> · {new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(new Date())}</span><span>JORNALISMO ESPORTIVO INDEPENDENTE</span></div>
        <section className="lead-grid"><div>{hero ? <ArticleCard article={hero} featured /> : <div className="lead-empty"><span className="eyebrow">A notícia não para</span><h1>O jogo<br /><em>acontece aqui.</em></h1><p>As principais histórias do esporte, os placares e cada lance que merece ser contado.</p><a className="button-primary" href="/noticias">Explorar notícias <ArrowRight size={15} /></a></div>}</div><aside className="top-stories"><div className="aside-title"><Zap size={15} /> EM DESTAQUE</div>{articles.filter(a => a.id !== hero?.id).slice(0, 4).map((a, i) => <a className="side-story" href={`/noticias/${a.slug}`} key={a.id}><b>0{i + 1}</b><span><small>{a.category}</small><strong>{a.title}</strong></span><ArrowRight size={14} /></a>)}{articles.length <= 1 && <p>As próximas notícias e análises entram aqui. Acompanhe a cobertura do New Sports.</p>}<a className="text-link" href="/noticias">Ver todas as notícias <ArrowRight size={14} /></a></aside></section>
        <section className="content-section"><div className="section-heading"><div><span className="eyebrow">Cobertura minuto a minuto</span><h2>Futebol ao vivo</h2></div><a className="text-link" href="/ao-vivo">Todos os placares <ArrowRight size={14} /></a></div><div className="match-grid">{live.slice(0, 3).map(m => <MatchCard key={m.id} match={m} />)}{!live.length && <div className="schedule-callout">Sem partidas ao vivo neste momento. <a href="/calendario">Confira o calendário do dia →</a></div>}</div></section>
        <section className="content-section"><div className="section-heading"><div><span className="eyebrow">Reportagens e análise</span><h2>Últimas notícias</h2></div><a className="text-link" href="/noticias">Ver todas <ArrowRight size={14} /></a></div><div className="article-grid">{articles.filter(a => a.id !== hero?.id).slice(0, 6).map(a => <ArticleCard key={a.id} article={a} />)}{!articles.length && !loading && <Empty>As notícias serão exibidas aqui assim que forem publicadas.</Empty>}</div></section>
        <section className="notes-section"><div><span className="eyebrow">Direto ao ponto</span><h2>Notas <em>rápidas</em></h2><p>As atualizações que movimentam o esporte, sem perder tempo.</p><a className="text-link" href="/notas">Mais notas <ArrowRight size={14} /></a></div><div>{notes.slice(0, 4).map(n => <article className="note-item" key={n.id}><b><Zap size={14} /></b><div><small>{n.category} · {formatDate(n.publishedAt)}</small><p>{n.text}</p></div></article>)}{!notes.length && <Empty>Novas notas rápidas serão publicadas aqui.</Empty>}</div></section>
        <section className="content-section"><div className="section-heading"><div><span className="eyebrow">Organize sua rodada</span><h2>Calendário esportivo</h2></div><a className="text-link" href="/calendario">Ver calendário <ArrowRight size={14} /></a></div><p className="schedule-callout">Escolha qualquer data e consulte partidas, horários, competições e resultados.</p></section>
      </>}
      {route.page === 'news' && <><div className="page-intro"><span className="eyebrow">Reportagens, análises e bastidores</span><h1>Últimas notícias</h1><p>O que acontece no futebol e no esporte, com informação e contexto.</p></div><label className="search-field"><Search size={17} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar notícia ou competição" /></label><div className="article-grid listing-grid">{filteredArticles.map(a => <ArticleCard key={a.id} article={a} />)}{!filteredArticles.length && !loading && <Empty>Nenhuma matéria encontrada.</Empty>}</div></>}
      {route.page === 'notes' && <><div className="page-intro"><span className="eyebrow">Plantão esportivo</span><h1>Notas rápidas</h1><p>Atualizações curtas para você acompanhar o que está acontecendo agora.</p></div><div className="notes-feed">{notes.map(n => <article className="feed-note" key={n.id}>{n.imageUrl && <img loading="lazy" src={n.imageUrl} alt="" />}<div><small>{n.category} · {formatDate(n.publishedAt)}</small><p>{n.text}</p><small>Por {n.authorName}</small></div></article>)}{!notes.length && !loading && <Empty>Nenhuma nota publicada por enquanto.</Empty>}</div></>}
      {route.page === 'live' && <><div className="page-intro"><span className="eyebrow"><Radio size={13} /> Atualização automática</span><h1>Futebol ao vivo</h1><p>Placares, status e partidas em andamento. Atualização automática a cada 15 segundos.</p></div><div className="live-feed-head"><i /> PARTIDAS EM ANDAMENTO <small>{live.length} jogos <button className="icon-button" aria-label="Atualizar placares" onClick={refresh}><RefreshCw size={15} /></button></small></div><div className="match-grid">{live.map(m => <MatchCard key={m.id} match={m} />)}{!live.length && !loading && <Empty>Nenhuma partida ao vivo agora. Consulte o calendário para ver os próximos jogos.</Empty>}</div><a className="button-secondary" href="/calendario"><CalendarDays size={15} /> Abrir calendário</a></>}
      {route.page === 'calendar' && <><div className="page-intro"><span className="eyebrow">Todas as competições disponíveis</span><h1>Calendário</h1><p>Consulte os jogos de futebol por data. Use as setas ou selecione um dia.</p></div><div className="calendar-toolbar"><button className="icon-button" aria-label="Dia anterior" onClick={() => changeDay(-1)}><ChevronLeft size={17} /></button><button onClick={() => setSelectedDate(today())}>Hoje</button><button onClick={() => changeDay(-1)}>Ontem</button><button onClick={() => changeDay(1)}>Amanhã</button><button className="icon-button" aria-label="Próximo dia" onClick={() => changeDay(1)}><ChevronRight size={17} /></button><label>Escolher data <input aria-label="Escolher data" type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} /></label></div><div className="calendar-date"><CalendarDays size={20} /><h2>{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(new Date(`${selectedDate}T12:00:00`))}</h2></div><div className="match-grid">{calendar.map(m => <MatchCard key={m.id} match={m} />)}{!calendar.length && !loading && <Empty>Nenhuma partida disponível para esta data.</Empty>}</div></>}
      {route.page === 'article' && (article ? <article className="article-detail"><a className="text-link" href="/noticias"><ChevronLeft size={15} /> Voltar às notícias</a><header className="article-detail-head"><span className="eyebrow">{article.category}</span><h1>{article.title}</h1><p>{article.subtitle}</p><small>Por {article.author?.name || 'Redação New Sports'} · {formatDate(article.publishedAt)}</small></header>{article.coverImage && <img className="detail-cover" src={article.coverImage} alt={article.title} />}{article.tags?.length > 0 && <div className="tag-row">{article.tags.map(t => <span key={t}>#{t}</span>)}</div>}<div className="article-body">{article.content.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div></article> : !loading && <Empty>Matéria não encontrada.</Empty>)}
      {route.page === 'match' && (match ? <><div className="page-intro"><span className="eyebrow">{match.tournament?.name}</span><h1>Central da partida</h1></div><section className="match-hero"><span className={`eyebrow ${isLive(match) ? 'live-status' : ''}`}>{match.statusText} {match.minute || ''}</span><div className="match-hero-score"><div><img src={match.homeTeam.logo || ''} alt="" /><h2>{match.homeTeam.name}</h2></div><strong>{score(match)}</strong><div><img src={match.awayTeam.logo || ''} alt="" /><h2>{match.awayTeam.name}</h2></div></div><p>{formatDate(match.startTimestamp)} · {match.venue || match.tournament?.name}</p><button className="button-primary" onClick={followMatch}><Bell size={15} /> Acompanhar partida</button></section><section className="content-section"><div className="section-heading"><h2>Eventos da partida</h2></div><div className="incident-list">{incidents.map(i => <article className="incident" key={i.id}><b>{i.time}'{i.addedTime ? ` + ${i.addedTime}` : ''}</b><span>{i.type === 'goal' ? '⚽' : i.type.toLowerCase().includes('card') ? '🟨' : i.type === 'substitution' ? '🔄' : '•'}</span><p>{i.player?.name || i.playerIn?.name || i.text || i.type}</p><small>{i.isHome ? match.homeTeam.name : match.awayTeam.name}{i.playerOut?.name ? ` · saiu ${i.playerOut.name}` : ''}</small></article>)}{!incidents.length && <Empty>Os eventos aparecerão quando estiverem disponíveis na fonte.</Empty>}</div></section></> : !loading && <Empty>Partida não encontrada ou indisponível.</Empty>)}
      {route.page === 'admin' && <><div className="page-intro"><span className="eyebrow">Publicação editorial</span><h1>Redação</h1><p>Cadastre matérias e notas esportivas para publicação no portal.</p></div><p className="inline-alert">Atenção: configure autenticação no servidor antes de expor o painel em produção. As rotas atuais de publicação ainda não exigem login.</p><div className="admin-tabs"><a href="#nova-materia">Nova matéria</a><a href="#nova-nota">Nova nota</a></div><form id="nova-materia" className="editor-form" onSubmit={publishArticle}><h2>Publicar matéria</h2><label>Título<input name="title" required maxLength={180} /></label><label>Subtítulo<input name="subtitle" maxLength={300} /></label><label>Conteúdo<textarea name="content" required rows={9} maxLength={30000} /></label><label>Imagem principal (URL)<input name="coverImage" type="url" /></label><label>Autor<input name="author" maxLength={100} defaultValue="Redação New Sports" /></label><label>Categoria<select name="category"><option>Futebol Brasileiro</option><option>Internacional</option><option>Mercado da Bola</option><option>Champions League</option><option>Libertadores</option><option>Seleção</option><option>Geral</option></select></label><label>Tags separadas por vírgula<input name="tags" /></label><label><input name="featured" type="checkbox" /> Destacar na página inicial</label><button className="button-primary" type="submit">Publicar matéria</button></form><form id="nova-nota" className="editor-form" onSubmit={publishNote}><h2>Publicar nota rápida</h2><label>Texto<textarea name="text" required maxLength={800} rows={4} /></label><label>Imagem (URL)<input name="imageUrl" type="url" /></label><label>Categoria<select name="category"><option>URGENTE</option><option>MERCADO DA BOLA</option><option>ESCALAÇÃO</option><option>BASTIDORES</option><option>SELEÇÃO</option><option>INTERNACIONAL</option></select></label><label>Autor<input name="authorName" defaultValue="Redação New Sports" /></label><button className="button-primary" type="submit">Publicar nota</button></form><div className="content-section"><div className="section-heading"><h2>Matérias publicadas</h2></div>{articles.slice(0, 8).map(a => <p key={a.id} className="side-story"><span><strong>{a.title}</strong></span><small>{formatDate(a.publishedAt)}</small></p>)}</div></>}
      {loading && <p className="loading-line" role="status">Atualizando informações…</p>}{error.startsWith('Falha') && <button className="button-secondary" onClick={refresh}><RefreshCw size={15} /> Tentar novamente</button>}
    </main>
    <footer className="site-footer"><div className="wrap footer-inner"><Brand /><p>O esporte acontece em cada lance. A notícia também.</p><nav><a href="/noticias">Notícias</a><a href="/notas">Notas</a><a href="/ao-vivo">Ao vivo</a><a href="/calendario">Calendário</a></nav><small>© {new Date().getFullYear()} New Sports · Jornalismo esportivo</small></div></footer>
  </>;
}
