import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Menu, Newspaper, Search, X } from 'lucide-react';
import type { Match } from './types';
import { getLiveMatches } from './lib/api';
import { registerServiceWorker } from './lib/push';
import { formatDateLong, isLive, score, statusLabel, todayStr } from './lib/format';
import HomeView from './views/HomeView';
import NewsListView from './views/NewsListView';
import ArticleDetailView from './views/ArticleDetailView';
import QuickNotesView from './views/QuickNotesView';
import LiveMatchesView from './views/LiveMatchesView';
import CalendarView from './views/CalendarView';
import MatchDetailView from './views/MatchDetailView';
import AdminView from './views/AdminView';
import MyTeamsView from './views/MyTeamsView';

export type Page =
  | 'home'
  | 'news'
  | 'article'
  | 'notes'
  | 'live'
  | 'calendar'
  | 'match'
  | 'admin'
  | 'teams';

export interface Route {
  page: Page;
  value?: string;
}

export function routeFromPath(path: string): Route {
  if (path.startsWith('/noticias/')) return { page: 'article', value: decodeURIComponent(path.slice(10)) };
  if (path === '/noticias') return { page: 'news' };
  if (path === '/notas') return { page: 'notes' };
  if (path === '/ao-vivo') return { page: 'live' };
  if (path === '/calendario') return { page: 'calendar' };
  if (path.startsWith('/jogo/')) return { page: 'match', value: decodeURIComponent(path.slice(6)) };
  if (path === '/admin') return { page: 'admin' };
  if (path === '/meus-times') return { page: 'teams' };
  return { page: 'home' };
}

export function navigate(path: string): void {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a className="brand" href="/" aria-label="New Sports — início">
      {/* Monograma NS branco sobre fundo navy — nunca sobre fundo claro */}
      <img src="/logo-ns-white.png" alt="New Sports" height={compact ? 48 : 56} />
      <span className="brand-text">
        <b>
          NEW <span>SPORTS</span>
        </b>
        <small>O jogo acontece aqui</small>
      </span>
    </a>
  );
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => routeFromPath(window.location.pathname));
  const [live, setLive] = useState<Match[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [mastheadQuery, setMastheadQuery] = useState('');

  const refreshLive = useCallback(async () => {
    try {
      const data = await getLiveMatches();
      setLive(Array.isArray(data) ? data.filter(isLive) : []);
    } catch {
      setLive([]);
    }
  }, []);

  useEffect(() => {
    // A navegação SPA não recarrega a página: quem fica com a aba aberta
    // manteria o JS velho em memória. Checa atualização do service worker
    // quando a aba volta a ficar visível e a cada ~15 min.
    let registration: ServiceWorkerRegistration | null = null;
    const update = () => {
      if (registration) void registration.update().catch(() => undefined);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') update();
    };
    void registerServiceWorker().then((reg) => {
      registration = reg;
    });
    document.addEventListener('visibilitychange', onVisibility);
    const timer = window.setInterval(update, 15 * 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const onPop = () => {
      setRoute(routeFromPath(window.location.pathname));
      setMenuOpen(false);
    };
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest('a');
      if (!anchor || anchor.target || anchor.origin !== window.location.origin) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const url = new URL(anchor.href);
      if (!url.pathname.startsWith('/') || url.pathname.startsWith('/api/')) return;
      event.preventDefault();
      navigate(url.pathname + url.search);
    };
    window.addEventListener('popstate', onPop);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('popstate', onPop);
      document.removeEventListener('click', onClick);
    };
  }, []);

  useEffect(() => {
    void refreshLive();
  }, [route.page, refreshKey, refreshLive]);

  // Atualização automática da faixa ao vivo a cada 15s nas páginas de placar
  useEffect(() => {
    if (route.page !== 'home' && route.page !== 'live' && route.page !== 'match') return;
    const timer = window.setInterval(() => setRefreshKey((k) => k + 1), 15000);
    return () => window.clearInterval(timer);
  }, [route.page]);

  const navClass = (page: Page | Page[]) =>
    (Array.isArray(page) ? page : [page]).includes(route.page) ? 'active' : '';

  const submitMastheadSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = mastheadQuery.trim();
    setMastheadQuery('');
    setMenuOpen(false);
    navigate(q ? `/noticias?search=${encodeURIComponent(q)}` : '/noticias');
  };

  return (
    <>
      <div className="topline">
        <div className="wrap">
          <b>NEW SPORTS · PLANTÃO ESPORTIVO</b>
          <span>Informação, emoção e jogo em tempo real</span>
        </div>
      </div>

      <header className="site-header">
        <div className="wrap header-inner">
          <Brand />
          <div className="masthead-meta">
            <b>Edição digital</b>
            <span>{formatDateLong(todayStr())}</span>
          </div>
          <button
            className="icon-button menu-toggle"
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          <div className="header-actions">
            <a className="btn btn-primary" href="/admin">
              <Newspaper size={15} /> <span>Redação</span>
            </a>
          </div>
        </div>
        <div className="masthead-nav">
          <div className="wrap">
            <nav className={`main-nav ${menuOpen ? 'open' : ''}`} aria-label="Navegação principal">
              <a className={navClass('home')} href="/">
                Início
              </a>
              <a className={navClass(['news', 'article'])} href="/noticias">
                Notícias
              </a>
              <a className={navClass('notes')} href="/notas">
                Notas
              </a>
              <a className={`${navClass('live')}`} href="/ao-vivo">
                <span className="nav-live-dot" aria-hidden="true" /> Ao vivo
              </a>
              <a className={navClass('calendar')} href="/calendario">
                Calendário
              </a>
              <a className={navClass('teams')} href="/meus-times">
                Meus times
              </a>
            </nav>
            <form className="masthead-search" onSubmit={submitMastheadSearch} role="search">
              <Search size={15} aria-hidden="true" />
              <input
                value={mastheadQuery}
                onChange={(e) => setMastheadQuery(e.target.value)}
                placeholder="Buscar notícia, time ou liga"
                aria-label="Buscar notícia, time ou liga"
              />
            </form>
          </div>
        </div>
      </header>

      {live.length > 0 && (
        <div className="live-strip">
          <div className="wrap live-strip-inner">
            <b>
              <i /> AO VIVO
            </b>
            {live.slice(0, 4).map((m) => (
              <a key={String(m.id)} href={`/jogo/${encodeURIComponent(String(m.id))}`}>
                <span className="live-min">{statusLabel(m)}</span>
                {m.homeTeam?.shortName || m.homeTeam?.name}
                <strong>{score(m)}</strong>
                {m.awayTeam?.shortName || m.awayTeam?.name}
              </a>
            ))}
            <a href="/ao-vivo">
              Todos os jogos <ArrowRight size={13} />
            </a>
          </div>
        </div>
      )}

      <main className="wrap page-content">
        {route.page === 'home' && <HomeView />}
        {route.page === 'news' && <NewsListView key={`news-${window.location.search}`} />}
        {route.page === 'article' && route.value && <ArticleDetailView slug={route.value} />}
        {route.page === 'notes' && <QuickNotesView />}
        {route.page === 'live' && <LiveMatchesView />}
        {route.page === 'calendar' && <CalendarView />}
        {route.page === 'match' && route.value && <MatchDetailView id={route.value} key={route.value} />}
        {route.page === 'admin' && <AdminView />}
        {route.page === 'teams' && <MyTeamsView />}
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <Brand compact />
          <p>O esporte acontece em cada lance. A notícia também.</p>
          <nav aria-label="Navegação do rodapé">
            <a href="/noticias">Notícias</a>
            <a href="/notas">Notas</a>
            <a href="/ao-vivo">Ao vivo</a>
            <a href="/calendario">Calendário</a>
            <a href="/meus-times">Meus times</a>
          </nav>
          <div className="footer-edition">
            <span>
              <b>New Sports</b> · Edição digital — {formatDateLong(todayStr())}
            </span>
            <span>Jornalismo esportivo independente</span>
          </div>
          <small>© {new Date().getFullYear()} New Sports · Jornalismo esportivo</small>
        </div>
      </footer>
    </>
  );
}
