import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import confetti from 'canvas-confetti';
import { Match, AppNotification, UserNotificationPreferences } from '../types';
import { playGoalSound, playCardSound, playNewsSound } from '../utils/audio';
import { sendBrowserNotification, getNotificationPermission, requestNotificationPermission } from '../utils/notifications';

interface AppContextType {
  liveMatches: Match[];
  notifications: AppNotification[];
  unreadCount: number;
  followedMatches: Set<string>;
  followedTeams: Set<string>;
  preferences: UserNotificationPreferences;
  activeGoalAlert: {
    visible: boolean;
    team: string;
    score: string;
    scorer?: string;
    minute?: string | number;
    matchId?: string | number;
  } | null;
  toggleFollowMatch: (matchId: string | number) => Promise<void>;
  toggleFollowTeam: (teamName: string) => Promise<void>;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  updatePreferences: (prefs: Partial<UserNotificationPreferences>) => void;
  requestPush: () => Promise<boolean>;
  dismissGoalAlert: () => void;
  refreshLiveMatches: () => Promise<void>;
  activeRoute: string;
  navigateTo: (route: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [liveMatches, setLiveMatches] = useState<Match[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [followedMatches, setFollowedMatches] = useState<Set<string>>(new Set());
  const [followedTeams, setFollowedTeams] = useState<Set<string>>(new Set(['Palmeiras', 'Flamengo', 'Real Madrid']));
  
  const [preferences, setPreferences] = useState<UserNotificationPreferences>(() => {
    try {
      const saved = localStorage.getItem('ns_prefs');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      enabled: true,
      goals: true,
      cards: true,
      matchStartEnd: true,
      articles: true,
      quickNotes: true,
      sound: true
    };
  });

  const [activeGoalAlert, setActiveGoalAlert] = useState<{
    visible: boolean;
    team: string;
    score: string;
    scorer?: string;
    minute?: string | number;
    matchId?: string | number;
  } | null>(null);

  // Simple hash router state
  const [activeRoute, setActiveRoute] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.hash.replace(/^#/, '') || '/';
    }
    return '/';
  });

  const navigateTo = useCallback((route: string) => {
    window.location.hash = route;
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const r = window.location.hash.replace(/^#/, '') || '/';
      setActiveRoute(r);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Save preferences
  useEffect(() => {
    try {
      localStorage.setItem('ns_prefs', JSON.stringify(preferences));
    } catch (e) {}
  }, [preferences]);

  // Fetch initial data
  const refreshLiveMatches = useCallback(async () => {
    try {
      const res = await fetch('/api/live');
      if (res.ok) {
        const data = await res.json();
        setLiveMatches(data);
      }
    } catch (e) {
      console.warn('Error fetching live:', e);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (e) {}
  }, []);

  const fetchFollows = useCallback(async () => {
    try {
      const res = await fetch('/api/follow/status');
      if (res.ok) {
        const data = await res.json();
        setFollowedMatches(new Set(data.matches || []));
        if (data.teams && data.teams.length > 0) {
          setFollowedTeams(new Set(data.teams));
        }
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    refreshLiveMatches();
    fetchNotifications();
    fetchFollows();
  }, [refreshLiveMatches, fetchNotifications, fetchFollows]);

  // Connect SSE real-time stream
  useEffect(() => {
    let eventSource: EventSource | null = null;

    const connectSSE = () => {
      eventSource = new EventSource('/api/events-stream');

      eventSource.addEventListener('live_update', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (Array.isArray(data.matches)) {
            setLiveMatches(data.matches);
          }
        } catch (err) {}
      });

      eventSource.addEventListener('notification', (e: MessageEvent) => {
        try {
          const notif: AppNotification = JSON.parse(e.data);
          setNotifications(prev => [notif, ...prev.filter(n => n.id !== notif.id)]);

          // Sound & Browser Notification
          if (preferences.enabled) {
            if (notif.type === 'GOAL' && preferences.goals) {
              if (preferences.sound) playGoalSound();
              sendBrowserNotification(notif);
            } else if (notif.type === 'CARD' && preferences.cards) {
              if (preferences.sound) playCardSound(notif.title.includes('VERMELHO'));
              sendBrowserNotification(notif);
            } else if (notif.type === 'NEW_ARTICLE' && preferences.articles) {
              if (preferences.sound) playNewsSound();
              sendBrowserNotification(notif);
            } else if (notif.type === 'QUICK_NOTE' && preferences.quickNotes) {
              if (preferences.sound) playNewsSound();
              sendBrowserNotification(notif);
            }
          }
        } catch (err) {}
      });

      eventSource.addEventListener('goal_alert', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          
          // Trigger Confetti!
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.15 },
            colors: ['#22c55e', '#ffffff', '#10b981', '#fbbf24']
          });

          setActiveGoalAlert({
            visible: true,
            team: data.scoringTeam || 'Equipe',
            score: data.newScore || '',
            scorer: data.scorer || data.player,
            minute: data.minute,
            matchId: data.matchId
          });

          if (preferences.sound) {
            playGoalSound();
          }

          // Auto dismiss banner after 7 seconds
          setTimeout(() => {
            setActiveGoalAlert(prev => (prev?.score === data.newScore ? null : prev));
          }, 7000);
        } catch (err) {}
      });

      eventSource.onerror = () => {
        eventSource?.close();
        // Retry after 5s
        setTimeout(connectSSE, 5000);
      };
    };

    connectSSE();

    // Fallback polling for live matches every 15s in case SSE is interrupted
    const fallbackPoll = setInterval(() => {
      refreshLiveMatches();
    }, 15000);

    return () => {
      eventSource?.close();
      clearInterval(fallbackPoll);
    };
  }, [preferences, refreshLiveMatches]);

  const toggleFollowMatch = async (matchId: string | number) => {
    const key = String(matchId);
    setFollowedMatches(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

    try {
      await fetch('/api/follow/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId })
      });
    } catch (e) {}
  };

  const toggleFollowTeam = async (teamName: string) => {
    setFollowedTeams(prev => {
      const next = new Set(prev);
      if (next.has(teamName)) next.delete(teamName);
      else next.add(teamName);
      return next;
    });

    try {
      await fetch('/api/follow/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamName })
      });
    } catch (e) {}
  };

  const markAsRead = async (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    try {
      await fetch(`/api/notifications/read/${id}`, { method: 'POST' });
    } catch (e) {}
  };

  const markAllAsRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    try {
      await fetch('/api/notifications/read-all', { method: 'POST' });
    } catch (e) {}
  };

  const updatePreferences = (prefs: Partial<UserNotificationPreferences>) => {
    setPreferences(prev => ({ ...prev, ...prefs }));
  };

  const requestPush = async () => {
    const granted = await requestNotificationPermission();
    if (granted) {
      updatePreferences({ enabled: true });
    }
    return granted;
  };

  const dismissGoalAlert = () => {
    setActiveGoalAlert(null);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        liveMatches,
        notifications,
        unreadCount,
        followedMatches,
        followedTeams,
        preferences,
        activeGoalAlert,
        toggleFollowMatch,
        toggleFollowTeam,
        markAsRead,
        markAllAsRead,
        updatePreferences,
        requestPush,
        dismissGoalAlert,
        refreshLiveMatches,
        activeRoute,
        navigateTo
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
