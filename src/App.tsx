import { useCallback, useEffect, useState } from 'react';
import type { Match } from './types';
import { getLiveMatches, getNotifications } from './lib/api';
import { applyLiveRefresh } from './lib/live';
import { registerServiceWorker } from './lib/push';
import { navigate, routeFromPath, type Route } from './lib/router';
import { AuthProvider } from './lib/auth';
import AppShell from './components/AppShell';
import SearchPalette from './components/SearchPalette';
import HomeView from './views/HomeView';
import NewsListView from './views/NewsListView';
import ArticleDetailView from './views/ArticleDetailView';
import QuickNotesView from './views/QuickNotesView';
import LiveMatchesView from './views/LiveMatchesView';
import CalendarView from './views/CalendarView';
import MatchDetailView from './views/MatchDetailView';
import AdminView from './views/AdminView';
import MyTeamsView from './views/MyTeamsView';
import AuthView from './views/AuthView';
import AuthCallbackView from './views/AuthCallbackView';

export default function App() {
  const [route, setRoute] = useState<Route>(() => routeFromPath(window.location.pathname));
  const [live, setLive] = useState<Match[]>([]);
  const [liveLoading, setLiveLoading] = useState(true);
  const [liveError, setLiveError] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // ÚNICA fonte de "ao vivo" do app: alimenta AppShell (sidebar, rail,
  // tab bar), SearchPalette, LiveMatchesView, HomeView e MyTeamsView.
  // Em caso de erro, MANTÉM a última lista boa (applyLiveRefresh) —
  // zerar aqui era o que fazia a sidebar dizer "nenhum jogo ao vivo"
  // enquanto o hub mostrava 5.
  const refreshLive = useCallback(async () => {
    try {
      const data = await getLiveMatches();
      setLive((prev) => applyLiveRefresh(prev, { ok: true, data }).live);
      setLiveError('');
    } catch {
      setLive((prev) => applyLiveRefresh(prev, { ok: false }).live);
      setLiveError('Não foi possível atualizar os placares ao vivo. Mostrando os últimos dados.');
    } finally {
      setLiveLoading(false);
    }
  }, []);

  const refreshUnread = useCallback(async () => {
    try {
      const data = await getNotifications();
      setUnreadCount(Array.isArray(data) ? data.filter((n) => !n.read).length : 0);
    } catch {
      /* sino segue sem selo */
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
    const onPop = () => setRoute(routeFromPath(window.location.pathname));
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest('a');
      if (!anchor || anchor.target || anchor.origin !== window.location.origin) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const url = new URL(anchor.href);
      if (!url.pathname.startsWith('/') || url.pathname.startsWith('/api/')) return;
      // Âncora na mesma página (#sobre): deixa o navegador rolar.
      if (url.pathname === window.location.pathname && url.hash && !url.search) return;
      event.preventDefault();
      navigate(url.pathname + url.search + url.hash);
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
    void refreshUnread();
  }, [route.page, refreshKey, refreshLive, refreshUnread]);

  // Atualização automática dos placares a cada 15s nas páginas de placar
  useEffect(() => {
    if (route.page !== 'home' && route.page !== 'live' && route.page !== 'match') return;
    const timer = window.setInterval(() => setRefreshKey((k) => k + 1), 15000);
    return () => window.clearInterval(timer);
  }, [route.page]);

  // Paleta de comando: ⌘K / Ctrl+K ou evento ns:open-search (top bars, toolbars).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    const onOpen = () => setSearchOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('ns:open-search', onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('ns:open-search', onOpen);
    };
  }, []);

  return (
    <AuthProvider>
      <AppShell
        route={route}
        live={live}
        liveLoading={liveLoading}
        unreadCount={unreadCount}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
      >
        {route.page === 'home' && <HomeView live={live} />}
        {route.page === 'news' && <NewsListView />}
        {route.page === 'article' && route.value && <ArticleDetailView slug={route.value} />}
        {route.page === 'notes' && <QuickNotesView />}
        {route.page === 'live' && (
          <LiveMatchesView live={live} loading={liveLoading} error={liveError} onRefresh={refreshLive} />
        )}
        {route.page === 'calendar' && <CalendarView />}
        {route.page === 'match' && route.value && <MatchDetailView id={route.value} key={route.value} />}
        {route.page === 'admin' && <AdminView />}
        {route.page === 'teams' && <MyTeamsView live={live} />}
        {route.page === 'auth' && <AuthView />}
        {route.page === 'authCallback' && <AuthCallbackView />}
        <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} live={live} />
      </AppShell>
    </AuthProvider>
  );
}
