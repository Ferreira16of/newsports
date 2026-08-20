import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { LiveMatchesTicker } from './components/LiveMatchesTicker';
import { Navbar } from './components/Navbar';
import { PushBanner } from './components/PushBanner';
import { GoalAlertModal } from './components/GoalAlertModal';
import { AuthModal } from './components/AuthModal';
import { OnboardingModal } from './components/OnboardingModal';
import { Footer } from './components/Footer';

// Views
import { HomeView } from './views/HomeView';
import { NewsListView } from './views/NewsListView';
import { ArticleDetailView } from './views/ArticleDetailView';
import { QuickNotesView } from './views/QuickNotesView';
import { LiveMatchesView } from './views/LiveMatchesView';
import { CalendarView } from './views/CalendarView';
import { MatchDetailView } from './views/MatchDetailView';
import { MyTeamsView } from './views/MyTeamsView';
import { AdminView } from './views/AdminView';

const RouterContent: React.FC = () => {
  const { activeRoute } = useApp();

  // Match detail route: /jogo/:id
  if (activeRoute.startsWith('/jogo/')) {
    const matchId = activeRoute.replace('/jogo/', '').split('?')[0];
    return <MatchDetailView id={matchId} />;
  }

  // Article detail route: /noticias/:slug
  if (activeRoute.startsWith('/noticias/') && !activeRoute.startsWith('/noticias?')) {
    const slug = activeRoute.replace('/noticias/', '').split('?')[0];
    return <ArticleDetailView slug={slug} />;
  }

  // News list with possible search or cat query: /noticias
  if (activeRoute.startsWith('/noticias')) {
    return <NewsListView />;
  }

  // Quick notes: /notas
  if (activeRoute.startsWith('/notas')) {
    return <QuickNotesView />;
  }

  // Live soccer: /ao-vivo
  if (activeRoute.startsWith('/ao-vivo')) {
    return <LiveMatchesView />;
  }

  // Sports Calendar: /calendario
  if (activeRoute.startsWith('/calendario')) {
    return <CalendarView />;
  }

  // Followed teams & preferences: /meus-times
  if (activeRoute.startsWith('/meus-times')) {
    return <MyTeamsView />;
  }

  // Admin & Publishing Suite: /admin
  if (activeRoute.startsWith('/admin')) {
    return <AdminView />;
  }

  // Default Home
  return <HomeView />;
};

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
          {/* Real-time ticker */}
          <LiveMatchesTicker />

          {/* Navigation bar */}
          <Navbar />

          {/* Web Push Prompt Banner */}
          <PushBanner />

          {/* Global Real-time Goal Alert Celebration */}
          <GoalAlertModal />

          {/* User Auth Modal (Login / Register / Forgot Password) */}
          <AuthModal />

          {/* Interactive Onboarding Flow for First Visit / New Users */}
          <OnboardingModal />

          {/* Main Content Area */}
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <RouterContent />
          </main>

          {/* Footer */}
          <Footer />
        </div>
      </AppProvider>
    </AuthProvider>
  );
}
