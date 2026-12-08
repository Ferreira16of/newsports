import { useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import { Bell, CalendarDays, LogOut, MoreHorizontal, Search, Star, UserRound } from 'lucide-react';
import type { Match } from '../types';
import type { Route } from '../lib/router';
import { formatDateLong, todayStr } from '../lib/format';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/useTheme';
import { saveAccountTheme } from '../lib/account';
import { supabase } from '../lib/supabase';
import type { ThemeChoice } from '../lib/theme';
import AppRail from './AppRail';
import BrandLogo from './BrandLogo';
import AppSidebar, { SidebarExpandButton } from './AppSidebar';
import BottomTabBar from './BottomTabBar';
import NotificationSheet from './NotificationSheet';
import ThemeSelector from './ThemeSelector';
import { openSearchPalette } from './SearchPalette';

/** Rodapé slim: uma linha — identidade + links + data da edição. */
export function AppFooter() {
  return (
    <footer className="app-footer" id="sobre">
      <span>
        <b>New Sports</b> · Jornalismo esportivo independente
      </span>
      <nav aria-label="Navegação do rodapé">
        <a href="/noticias">Notícias</a>
        <a href="/notas">Notas</a>
        <a href="/ao-vivo">Ao vivo</a>
        <a href="/calendario">Calendário</a>
        <a href="/meus-times">Meus times</a>
      </nav>
      <span>Edição digital — {formatDateLong(todayStr())}</span>
    </footer>
  );
}

/**
 * Shell global (todas as rotas): rail 64px + sidebar 240px colapsável
 * no desktop; top bar com busca ⌘K; BottomTabBar com 5 abas no mobile;
 * AppFooter slim. Substitui topline, masthead em dois andares,
 * masthead-nav, live-strip e rodapé grande.
 */
export default function AppShell({
  route,
  live,
  liveLoading = false,
  unreadCount,
  sidebarCollapsed,
  onToggleSidebar,
  children,
}: {
  route: Route;
  live: Match[];
  liveLoading?: boolean;
  unreadCount: number;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  children: ReactNode;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { user, authAvailable, signOut } = useAuth();
  const persistTheme = useCallback(
    (c: ThemeChoice) => {
      if (user && supabase) void saveAccountTheme(supabase, user.id, c).catch(() => undefined);
    },
    [user],
  );
  const { choice, setChoice } = useTheme(persistTheme);
  const liveCount = live.length;
  const avatarLetter = (user?.email?.trim().charAt(0) ?? '?').toUpperCase();

  const handleSignOut = () => {
    setAccountOpen(false);
    setMoreOpen(false);
    void signOut();
  };

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <AppRail page={route.page} liveCount={liveCount} />
      <AppSidebar live={live} liveLoading={liveLoading} collapsed={sidebarCollapsed} onToggle={onToggleSidebar} themeChoice={choice} onThemeChange={setChoice} />

      <div className="app-main-wrap">
        {/* Top bar mobile: monograma + busca + sino + menu "…" */}
        <header className="app-topbar app-topbar-mobile">
          <a className="app-topbar-brand" href="/" aria-label="New Sports — início">
            <BrandLogo height={28} />
          </a>
          <span className="app-topbar-spacer" />
          <button type="button" className="icon-button app-topbar-icon" onClick={openSearchPalette} aria-label="Buscar">
            <Search size={17} />
          </button>
          <button
            type="button"
            className="icon-button app-topbar-icon app-topbar-bell"
            onClick={() => setNotifOpen(true)}
            aria-label="Notificações"
          >
            <Bell size={17} />
            {unreadCount > 0 && <span className="app-topbar-dot" aria-label={`${unreadCount} notificações não lidas`} />}
          </button>
          <button
            type="button"
            className="icon-button app-topbar-icon"
            onClick={() => setMoreOpen((v) => !v)}
            aria-label="Mais opções"
            aria-expanded={moreOpen}
          >
            <MoreHorizontal size={17} />
          </button>
          {moreOpen && (
            <div className="app-topbar-menu">
              <a href="/notas" onClick={() => setMoreOpen(false)}>
                Notas
              </a>
              <a href="/admin" onClick={() => setMoreOpen(false)}>
                Redação
              </a>
              {authAvailable &&
                (user ? (
                  <>
                    <a href="/meus-times" onClick={() => setMoreOpen(false)}>
                      Minha conta
                    </a>
                    <a
                      href="/"
                      onClick={(e) => {
                        e.preventDefault();
                        handleSignOut();
                      }}
                    >
                      Sair
                    </a>
                  </>
                ) : (
                  <a href="/entrar" onClick={() => setMoreOpen(false)}>
                    Entrar
                  </a>
                ))}
              <div className="app-topbar-menu-theme">
                <ThemeSelector choice={choice} onChange={setChoice} />
              </div>
            </div>
          )}
        </header>

        {/* Top bar desktop: busca em pill + sino */}
        <header className="app-topbar app-topbar-desktop">
          {sidebarCollapsed && <SidebarExpandButton onToggle={onToggleSidebar} />}
          <button type="button" className="app-topbar-search" onClick={openSearchPalette}>
            <Search size={15} aria-hidden="true" />
            <span>Buscar notícia, time ou liga</span>
            <kbd>⌘K</kbd>
          </button>
          <span className="app-topbar-spacer" />
          <ThemeSelector choice={choice} onChange={setChoice} />
          <button
            type="button"
            className="icon-button app-topbar-icon app-topbar-bell"
            onClick={() => setNotifOpen(true)}
            aria-label="Notificações"
          >
            <Bell size={17} />
            {unreadCount > 0 && <span className="app-topbar-dot" aria-label={`${unreadCount} notificações não lidas`} />}
          </button>
          {!authAvailable ? (
            <span className="topbar-auth-unavailable" title="Login ainda não configurado neste ambiente">
              Login indisponível
            </span>
          ) : user ? (
            <span className="topbar-account">
              <button
                type="button"
                className="topbar-avatar"
                onClick={() => setAccountOpen((v) => !v)}
                aria-label={`Conta de ${user.email}`}
                aria-expanded={accountOpen}
              >
                {avatarLetter}
              </button>
              {accountOpen && (
                <span className="app-topbar-menu topbar-account-menu">
                  <span className="topbar-account-email">{user.email}</span>
                  <a href="/meus-times" onClick={() => setAccountOpen(false)}>
                    Meus times
                  </a>
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      handleSignOut();
                    }}
                  >
                    <LogOut size={13} /> Sair
                  </a>
                </span>
              )}
            </span>
          ) : (
            <a className="btn btn-ghost btn-small topbar-login" href="/entrar">
              <UserRound size={14} /> Entrar
            </a>
          )}
        </header>

        {/* 2ª linha desktop: barra de esportes (Sofascore §4.1). */}
        <nav className="app-sports-bar" aria-label="Esportes">
          <a href="/" className={route.page === 'home' || route.page === 'live' || route.page === 'match' ? 'active' : ''}>
            Futebol
          </a>
          <a href="/meus-times" className={route.page === 'teams' ? 'active' : ''}>
            <Star size={13} /> Favoritos
          </a>
          <a href="/calendario" className={route.page === 'calendar' ? 'active' : ''}>
            <CalendarDays size={13} /> Agenda
          </a>
        </nav>

        <main className="app-main">{children}</main>
        <AppFooter />
      </div>

      <BottomTabBar page={route.page} liveCount={liveCount} />
      <NotificationSheet open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
}
