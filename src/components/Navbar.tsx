import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  Volume2,
  VolumeX,
  Search,
  Menu,
  X,
  Radio,
  Newspaper,
  Zap,
  Calendar,
  Heart,
  Settings,
  Flame,
  CheckCircle2,
  ExternalLink,
  User as UserIcon,
  LogOut,
  ChevronDown,
  Sparkles
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { AppNotification } from '../types';

export const Navbar: React.FC = () => {
  const {
    activeRoute,
    navigateTo,
    liveMatches,
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    preferences,
    updatePreferences
  } = useApp();

  const { user, profile, openAuthModal, logout } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const dropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNotifDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems = [
    { label: 'Início', route: '/', icon: Flame },
    {
      label: 'Ao Vivo',
      route: '/ao-vivo',
      icon: Radio,
      badge: liveMatches.length > 0 ? liveMatches.length : undefined
    },
    { label: 'Notícias', route: '/noticias', icon: Newspaper },
    { label: 'Notas Rápidas', route: '/notas', icon: Zap },
    { label: 'Calendário', route: '/calendario', icon: Calendar },
    { label: 'Meus Times', route: '/meus-times', icon: Heart },
    { label: 'Admin', route: '/admin', icon: Settings, isSpecial: true }
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigateTo(`/noticias?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  const handleNotificationClick = (notif: AppNotification) => {
    markAsRead(notif.id);
    setNotifDropdownOpen(false);
    if (notif.matchId) {
      navigateTo(`/jogo/${notif.matchId}`);
    } else if (notif.articleSlug) {
      navigateTo(`/noticias/${notif.articleSlug}`);
    } else {
      navigateTo('/noticias');
    }
  };

  return (
    <header className="bg-slate-900/95 border-b border-slate-800 sticky top-12 z-30 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div onClick={() => navigateTo('/')} className="shrink-0">
            <BrandLogo size="md" />
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2">
            {navItems.map((item) => {
              const isActive = activeRoute === item.route || (item.route !== '/' && activeRoute.startsWith(item.route));
              const Icon = item.icon;

              return (
                <button
                  key={item.route}
                  onClick={() => navigateTo(item.route)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-sm shadow-emerald-950'
                      : item.isSpecial
                      ? 'text-slate-400 hover:text-white hover:bg-slate-800/80 border border-dashed border-slate-700'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black bg-red-600 text-white animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Action Buttons: Sound, Search, Notifications, Mobile Menu */}
          <div className="flex items-center gap-2">
            {/* Audio Toggle */}
            <button
              onClick={() => updatePreferences({ sound: !preferences.sound })}
              className={`p-2 rounded-lg transition-colors ${
                preferences.sound
                  ? 'text-emerald-400 hover:bg-emerald-950/50 bg-emerald-500/10'
                  : 'text-slate-500 hover:bg-slate-800 bg-slate-800/50'
              }`}
              title={preferences.sound ? 'Alertas sonoros ativados' : 'Alertas sonoros mudos'}
            >
              {preferences.sound ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>

            {/* Quick Search */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              title="Buscar notícias"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Notifications Bell Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                className={`p-2 rounded-lg transition-colors relative ${
                  notifDropdownOpen ? 'bg-slate-800 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="Notificações em tempo real"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-emerald-500 text-slate-950 text-[10px] font-bold rounded-full flex items-center justify-center animate-bounce font-mono">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Dropdown Menu */}
              {notifDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white">Central de Alertas</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 font-mono">
                          {unreadCount} novos
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="text-xs text-slate-400 hover:text-emerald-400 flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Marcar lidas
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/60">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-slate-500 text-sm">
                        Nenhuma notificação recebida ainda.
                      </div>
                    ) : (
                      notifications.slice(0, 15).map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => handleNotificationClick(notif)}
                          className={`p-3.5 hover:bg-slate-800/70 transition-colors cursor-pointer flex gap-3 items-start ${
                            !notif.read ? 'bg-slate-800/40' : ''
                          }`}
                        >
                          <div className="text-xl shrink-0 mt-0.5">
                            {notif.type === 'GOAL' && '⚽'}
                            {notif.type === 'CARD' && (notif.title.includes('VERMELHO') ? '🟥' : '🟨')}
                            {notif.type === 'NEW_ARTICLE' && '📰'}
                            {notif.type === 'QUICK_NOTE' && '⚡'}
                            {notif.type === 'MATCH_START' && '⏱️'}
                            {notif.type === 'MATCH_END' && '🏁'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-200 truncate">{notif.title}</p>
                            <p className="text-xs text-slate-400 line-clamp-2 mt-0.5">{notif.message}</p>
                            <span className="text-[10px] text-slate-500 mt-1 block font-mono">
                              {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          {!notif.read && (
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 mt-1.5" />
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-2 bg-slate-950 border-t border-slate-800 text-center">
                    <button
                      onClick={() => {
                        setNotifDropdownOpen(false);
                        navigateTo('/meus-times');
                      }}
                      className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
                    >
                      Configurar Preferências de Alertas →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* User Auth Profile Dropdown */}
            <div className="relative" ref={userMenuRef}>
              {user ? (
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-all cursor-pointer"
                >
                  {profile?.photoURL ? (
                    <img
                      src={profile.photoURL}
                      alt={profile.displayName || 'Usuário'}
                      className="w-6 h-6 rounded-full object-cover border border-emerald-500/50"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-xs font-bold text-emerald-400">
                      {(profile?.displayName || user.email || 'U').substring(0, 1).toUpperCase()}
                    </div>
                  )}
                  <span className="hidden sm:inline-block text-xs font-bold text-slate-200 max-w-[100px] truncate">
                    {profile?.displayName || user.email?.split('@')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:inline-block" />
                </button>
              ) : (
                <button
                  onClick={() => openAuthModal('login')}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-emerald-950/40 cursor-pointer"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Entrar</span>
                </button>
              )}

              {/* User Dropdown */}
              {user && userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="p-4 bg-slate-950 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                      {profile?.photoURL ? (
                        <img
                          src={profile.photoURL}
                          alt={profile.displayName || 'Usuário'}
                          className="w-10 h-10 rounded-full object-cover border-2 border-emerald-500"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-base font-bold text-emerald-400">
                          {(profile?.displayName || user.email || 'U').substring(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-white truncate">{profile?.displayName || 'Torcedor'}</p>
                        <p className="text-xs text-slate-400 truncate">{user.email}</p>
                        {profile?.role === 'admin' && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            Administrador
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-2 space-y-1">
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        window.dispatchEvent(new CustomEvent('open_onboarding'));
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/40 transition-colors text-left"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Personalizar Meu Feed</span>
                    </button>

                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        navigateTo('/meus-times');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left"
                    >
                      <Heart className="w-4 h-4 text-emerald-400" />
                      <span>Meus Clubes Favoritos</span>
                    </button>

                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        navigateTo('/admin');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left"
                    >
                      <Settings className="w-4 h-4 text-slate-400" />
                      <span>Painel Editorial & Admin</span>
                    </button>

                    <div className="border-t border-slate-800/80 my-1" />

                    <button
                      onClick={async () => {
                        setUserDropdownOpen(false);
                        await logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-950/40 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sair da Conta</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Expandable Search Input */}
        {searchOpen && (
          <div className="py-3 border-t border-slate-800 animate-in slide-in-from-top-2 duration-150">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar notícias, clubes, jogadores ou competições..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                autoFocus
              />
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold px-4 py-2 rounded-lg text-sm transition-colors"
              >
                Buscar
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-slate-950 px-4 pt-4 pb-6 space-y-3">
          {/* User Account Info in Mobile Drawer */}
          <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
            {user ? (
              <div className="flex items-center gap-3 min-w-0">
                {profile?.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName || 'Usuário'}
                    className="w-10 h-10 rounded-full object-cover border border-emerald-500"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-sm font-bold text-emerald-400">
                    {(profile?.displayName || user.email || 'U').substring(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">{profile?.displayName || 'Torcedor'}</p>
                  <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between w-full">
                <span className="text-xs text-slate-300">Acesse sua conta para personalizar:</span>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal('login');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs uppercase"
                >
                  Entrar
                </button>
              </div>
            )}

            {user && (
              <button
                onClick={async () => {
                  setMobileMenuOpen(false);
                  await logout();
                }}
                className="p-2 text-red-400 hover:text-red-300"
                title="Sair"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="space-y-1">
            {navItems.map((item) => {
              const isActive = activeRoute === item.route || (item.route !== '/' && activeRoute.startsWith(item.route));
              const Icon = item.icon;

              return (
                <button
                  key={item.route}
                  onClick={() => {
                    navigateTo(item.route);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-3 rounded-lg text-base font-semibold ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-red-600 text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
            {/* Quick action to personalize feed in mobile */}
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                window.dispatchEvent(new CustomEvent('open_onboarding'));
              }}
              className="w-full flex items-center justify-between px-3 py-3 rounded-xl text-base font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20"
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <span>Personalizar Meu Feed</span>
              </div>
              <span className="text-xs bg-emerald-500 text-slate-950 px-2 py-0.5 rounded-full font-black uppercase">Novo</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
