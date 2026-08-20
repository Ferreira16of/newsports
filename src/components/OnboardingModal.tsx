import React, { useState, useEffect, useMemo } from 'react';
import { 
  Flame, 
  Heart, 
  Trophy, 
  Newspaper, 
  Bell, 
  User, 
  Check, 
  ArrowRight, 
  Sparkles, 
  Radio, 
  CheckCircle2, 
  AlertCircle,
  X,
  Lock,
  Mail,
  Shield,
  Search
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';

interface ClubItem {
  id: number;
  name: string;
  country: string;
  logo: string;
}

interface CompetitionItem {
  id: number;
  slug: string;
  name: string;
  country: string;
  logo: string;
  emoji: string;
}

export const OnboardingModal: React.FC = () => {
  const { user, profile, loginGoogle, loginEmail, registerEmail } = useAuth();
  const { toggleFollowTeam, updatePreferences, requestPush } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(1); // 1 to 7

  // ZERO pre-selected items - The user chooses freely
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [selectedCompetitions, setSelectedCompetitions] = useState<string[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  
  // Search filters
  const [teamSearch, setTeamSearch] = useState('');
  const [compSearch, setCompSearch] = useState('');

  const [notifOptions, setNotifOptions] = useState({
    goals: true,
    cards: true,
    matchStart: true,
    matchEnd: true,
    breakingNews: true,
    transfers: true
  });

  // Auth sub-form state
  const [authMode, setAuthMode] = useState<'options' | 'register' | 'login'>('options');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Check if onboarding was completed
  useEffect(() => {
    const isCompleted = localStorage.getItem('ns_onboarding_completed');
    if (!isCompleted) {
      setIsOpen(true);
    }
  }, []);

  // Listen to external trigger (e.g. user clicks "Personalizar Feed")
  useEffect(() => {
    const handleOpen = () => {
      setStep(1);
      setIsOpen(true);
    };
    window.addEventListener('open_onboarding', handleOpen);
    return () => window.removeEventListener('open_onboarding', handleOpen);
  }, []);

  // If user logs in during step 6, advance to step 7 (Final)
  useEffect(() => {
    if (user && step === 6) {
      // Sync selected teams to user's favorites
      selectedTeams.forEach(t => toggleFollowTeam(t));
      setStep(7);
    }
  }, [user, step]);

  // List of Clubs with Sofascore CDN Logos
  const popularClubs: ClubItem[] = [
    { id: 1963, name: 'Palmeiras', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1963/image' },
    { id: 5981, name: 'Flamengo', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/5981/image' },
    { id: 1957, name: 'Corinthians', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1957/image' },
    { id: 1981, name: 'São Paulo', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1981/image' },
    { id: 1968, name: 'Santos', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1968/image' },
    { id: 5926, name: 'Grêmio', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/5926/image' },
    { id: 1966, name: 'Internacional', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1966/image' },
    { id: 1977, name: 'Atlético-MG', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1977/image' },
    { id: 1954, name: 'Cruzeiro', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1954/image' },
    { id: 1958, name: 'Botafogo', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1958/image' },
    { id: 1974, name: 'Vasco', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1974/image' },
    { id: 1961, name: 'Fluminense', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1961/image' },
    { id: 1955, name: 'Bahia', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1955/image' },
    { id: 2020, name: 'Fortaleza', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/2020/image' },
    { id: 1967, name: 'Athletico-PR', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1967/image' },
    { id: 1999, name: 'Red Bull Bragantino', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1999/image' },
    { id: 1962, name: 'Vitória', country: '🇧🇷 Brasil', logo: 'https://api.sofascore.app/api/v1/team/1962/image' },
    { id: 2829, name: 'Real Madrid', country: '🇪🇸 Espanha', logo: 'https://api.sofascore.app/api/v1/team/2829/image' },
    { id: 2817, name: 'Barcelona', country: '🇪🇸 Espanha', logo: 'https://api.sofascore.app/api/v1/team/2817/image' },
    { id: 17, name: 'Manchester City', country: '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Inglaterra', logo: 'https://api.sofascore.app/api/v1/team/17/image' },
    { id: 44, name: 'Liverpool', country: '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Inglaterra', logo: 'https://api.sofascore.app/api/v1/team/44/image' },
    { id: 42, name: 'Arsenal', country: '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Inglaterra', logo: 'https://api.sofascore.app/api/v1/team/42/image' },
    { id: 38, name: 'Chelsea', country: '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Inglaterra', logo: 'https://api.sofascore.app/api/v1/team/38/image' },
    { id: 35, name: 'Manchester United', country: '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Inglaterra', logo: 'https://api.sofascore.app/api/v1/team/35/image' },
    { id: 1644, name: 'PSG', country: '🇫🇷 França', logo: 'https://api.sofascore.app/api/v1/team/1644/image' },
    { id: 2569, name: 'Bayern de Munique', country: '🇩🇪 Alemanha', logo: 'https://api.sofascore.app/api/v1/team/2569/image' },
    { id: 2597, name: 'Borussia Dortmund', country: '🇩🇪 Alemanha', logo: 'https://api.sofascore.app/api/v1/team/2597/image' },
    { id: 2687, name: 'Juventus', country: '🇮🇹 Itália', logo: 'https://api.sofascore.app/api/v1/team/2687/image' },
    { id: 2692, name: 'Milan', country: '🇮🇹 Itália', logo: 'https://api.sofascore.app/api/v1/team/2692/image' },
    { id: 2697, name: 'Inter de Milão', country: '🇮🇹 Itália', logo: 'https://api.sofascore.app/api/v1/team/2697/image' },
    { id: 3211, name: 'Boca Juniors', country: '🇦🇷 Argentina', logo: 'https://api.sofascore.app/api/v1/team/3211/image' },
    { id: 3212, name: 'River Plate', country: '🇦🇷 Argentina', logo: 'https://api.sofascore.app/api/v1/team/3212/image' },
    { id: 6998, name: 'Al-Hilal', country: '🇸🇦 Arábia Saudita', logo: 'https://api.sofascore.app/api/v1/team/6998/image' },
    { id: 7000, name: 'Al-Nassr', country: '🇸🇦 Arábia Saudita', logo: 'https://api.sofascore.app/api/v1/team/7000/image' }
  ];

  // List of Competitions with Sofascore CDN Logos
  const competitionsList: CompetitionItem[] = [
    { id: 325, slug: 'Brasileirão', name: 'Brasileirão Série A', country: 'Brasil', emoji: '🇧🇷', logo: 'https://api.sofascore.app/api/v1/unique-tournament/325/image' },
    { id: 384, slug: 'Libertadores', name: 'Copa Libertadores', country: 'América do Sul', emoji: '🏆', logo: 'https://api.sofascore.app/api/v1/unique-tournament/384/image' },
    { id: 373, slug: 'Copa do Brasil', name: 'Copa do Brasil', country: 'Brasil', emoji: '🏆', logo: 'https://api.sofascore.app/api/v1/unique-tournament/373/image' },
    { id: 7, slug: 'Champions League', name: 'UEFA Champions League', country: 'Europa', emoji: '🇪🇺', logo: 'https://api.sofascore.app/api/v1/unique-tournament/7/image' },
    { id: 17, slug: 'Premier League', name: 'Premier League', country: 'Inglaterra', emoji: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', logo: 'https://api.sofascore.app/api/v1/unique-tournament/17/image' },
    { id: 8, slug: 'LaLiga', name: 'LaLiga', country: 'Espanha', emoji: '🇪🇸', logo: 'https://api.sofascore.app/api/v1/unique-tournament/8/image' },
    { id: 23, slug: 'Serie A', name: 'Serie A Italiana', country: 'Itália', emoji: '🇮🇹', logo: 'https://api.sofascore.app/api/v1/unique-tournament/23/image' },
    { id: 35, slug: 'Bundesliga', name: 'Bundesliga', country: 'Alemanha', emoji: '🇩🇪', logo: 'https://api.sofascore.app/api/v1/unique-tournament/35/image' },
    { id: 16, slug: 'Copa do Mundo', name: 'Copa do Mundo FIFA', country: 'Mundo', emoji: '🌎', logo: 'https://api.sofascore.app/api/v1/unique-tournament/16/image' },
    { id: 390, slug: 'Sul-Americana', name: 'Copa Sul-Americana', country: 'América do Sul', emoji: '🏆', logo: 'https://api.sofascore.app/api/v1/unique-tournament/390/image' },
    { id: 679, slug: 'Europa League', name: 'UEFA Europa League', country: 'Europa', emoji: '🇪🇺', logo: 'https://api.sofascore.app/api/v1/unique-tournament/679/image' },
    { id: 390, slug: 'Brasileirão Série B', name: 'Brasileirão Série B', country: 'Brasil', emoji: '🇧🇷', logo: 'https://api.sofascore.app/api/v1/unique-tournament/390/image' }
  ];

  const newsInterestsList = [
    { id: 'Futebol brasileiro', label: 'Futebol brasileiro', emoji: '⚽' },
    { id: 'Futebol internacional', label: 'Futebol internacional', emoji: '🌎' },
    { id: 'Mercado da bola', label: 'Mercado da bola', emoji: '🚨' },
    { id: 'Competições', label: 'Competições & Fases Finais', emoji: '🏆' },
    { id: 'Transferências', label: 'Transferências & Bastidores', emoji: '👕' },
    { id: 'Estatísticas', label: 'Estatísticas & Táticas', emoji: '📊' },
    { id: 'Notícias urgentes', label: 'Notícias urgentes & Plantão', emoji: '🔥' }
  ];

  // Filtered lists based on search
  const filteredClubs = useMemo(() => {
    if (!teamSearch.trim()) return popularClubs;
    return popularClubs.filter(c => 
      c.name.toLowerCase().includes(teamSearch.toLowerCase()) || 
      c.country.toLowerCase().includes(teamSearch.toLowerCase())
    );
  }, [teamSearch]);

  const filteredCompetitions = useMemo(() => {
    if (!compSearch.trim()) return competitionsList;
    return competitionsList.filter(c => 
      c.name.toLowerCase().includes(compSearch.toLowerCase()) || 
      c.country.toLowerCase().includes(compSearch.toLowerCase())
    );
  }, [compSearch]);

  const handleToggleTeam = (teamName: string) => {
    if (selectedTeams.includes(teamName)) {
      setSelectedTeams(selectedTeams.filter(t => t !== teamName));
    } else {
      setSelectedTeams([...selectedTeams, teamName]);
    }
  };

  const handleToggleComp = (slug: string) => {
    if (selectedCompetitions.includes(slug)) {
      setSelectedCompetitions(selectedCompetitions.filter(c => c !== slug));
    } else {
      setSelectedCompetitions([...selectedCompetitions, slug]);
    }
  };

  const handleToggleInterest = (id: string) => {
    if (selectedInterests.includes(id)) {
      setSelectedInterests(selectedInterests.filter(i => i !== id));
    } else {
      setSelectedInterests([...selectedInterests, id]);
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError(null);
    setSubmittingAuth(true);
    try {
      await loginGoogle();
      // Step 7 will be triggered via useEffect
    } catch (err: any) {
      setAuthError(err.message || 'Falha ao autenticar com Google');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmittingAuth(true);
    try {
      if (authMode === 'register') {
        if (!email || !password || !name) throw new Error('Preencha todos os campos.');
        await registerEmail(email, password, name);
      } else {
        if (!email || !password) throw new Error('Preencha seu e-mail e senha.');
        await loginEmail(email, password);
      }
    } catch (err: any) {
      setAuthError(err.message || 'Erro na autenticação.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleFinishOnboarding = () => {
    // Apply preferences & teams
    selectedTeams.forEach(t => toggleFollowTeam(t));
    updatePreferences({
      goals: notifOptions.goals,
      cards: notifOptions.cards,
      matchStartEnd: notifOptions.matchStart
    });
    localStorage.setItem('ns_onboarding_completed', 'true');
    setIsOpen(false);
  };

  const handleSkipOrClose = () => {
    localStorage.setItem('ns_onboarding_completed', 'true');
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
      <div 
        className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Progress Bar & Header */}
        <div className="px-6 pt-5 pb-3 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-emerald-400">
              PASSO {step} DE 7
            </span>
            <div className="flex gap-1.5 ml-2">
              {[1, 2, 3, 4, 5, 6, 7].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    s === step
                      ? 'w-6 bg-emerald-400'
                      : s < step
                      ? 'w-2 bg-emerald-600'
                      : 'w-2 bg-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            onClick={handleSkipOrClose}
            className="text-xs font-semibold text-slate-500 hover:text-slate-300 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            Pular
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">

          {/* PASSO 1: 🟢 Boas-vindas */}
          {step === 1 && (
            <div className="text-center space-y-6 py-4 animate-in fade-in duration-300">
              <div className="flex justify-center">
                <BrandLogo size="xl" showText={false} />
              </div>

              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>BEM-VINDO AO NEW SPORTS</span>
                </div>
                <h1 className="font-display font-black text-3xl sm:text-4xl text-white uppercase tracking-tight">
                  Seu futebol. <span className="text-emerald-400">Do seu jeito.</span>
                </h1>
                <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  Acompanhe placares em tempo real, lances traduzidos, alertas de gols, notícias exclusivas e tudo sobre os times que você ama.
                </p>
              </div>

              <div className="pt-4">
                <button
                  onClick={() => setStep(2)}
                  className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-xl shadow-emerald-950/60 flex items-center justify-center gap-2 mx-auto transition-all cursor-pointer hover:scale-102"
                >
                  <span>Começar</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* PASSO 2: ⚽ Escolha seus times */}
          {step === 2 && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="text-center space-y-1">
                <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-mono font-bold uppercase">
                  <span>⚽ PASSO 2</span>
                </div>
                <h2 className="font-display font-black text-2xl text-white uppercase tracking-tight">
                  Quais times você acompanha?
                </h2>
                <p className="text-xs text-slate-400">
                  Selecione pelo menos 1 para personalizar sua experiência. ({selectedTeams.length} selecionados)
                </p>
              </div>

              {/* Search Bar for Teams */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={teamSearch}
                  onChange={(e) => setTeamSearch(e.target.value)}
                  placeholder="Buscar time (ex: Palmeiras, Real Madrid, Flamengo...)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Grid de Clubes com Logos Oficiais Sofascore */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto p-1">
                {filteredClubs.map((club) => {
                  const isSelected = selectedTeams.includes(club.name);
                  return (
                    <button
                      key={club.id}
                      onClick={() => handleToggleTeam(club.name)}
                      className={`p-2.5 rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer group ${
                        isSelected
                          ? 'bg-emerald-950/80 border-emerald-500 text-white shadow-lg shadow-emerald-950/60 ring-1 ring-emerald-500/50'
                          : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 p-1 flex items-center justify-center shrink-0">
                          <img
                            src={club.logo}
                            alt={club.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              // Fallback if image blocked
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate group-hover:text-emerald-400 transition-colors">
                            {club.name}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">{club.country}</p>
                        </div>
                      </div>

                      <div className="shrink-0 ml-1">
                        {isSelected ? (
                          <div className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full border border-slate-700 group-hover:border-slate-500" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setStep(3)}
                disabled={selectedTeams.length === 0}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>{selectedTeams.length === 0 ? 'Selecione pelo menos 1 time' : `Continuar (${selectedTeams.length})`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* PASSO 3: 🏆 Escolha suas competições */}
          {step === 3 && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="text-center space-y-1">
                <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-mono font-bold uppercase">
                  <span>🏆 PASSO 3</span>
                </div>
                <h2 className="font-display font-black text-2xl text-white uppercase tracking-tight">
                  Quais campeonatos você acompanha?
                </h2>
                <p className="text-xs text-slate-400">
                  Selecione as ligas e copas que você mais segue. ({selectedCompetitions.length} selecionadas)
                </p>
              </div>

              {/* Search Bar for Competitions */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={compSearch}
                  onChange={(e) => setCompSearch(e.target.value)}
                  placeholder="Buscar campeonato (ex: Brasileirão, Champions, Premier League...)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Grid de Competições com Logos Oficiais Sofascore */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto p-1">
                {filteredCompetitions.map((comp) => {
                  const isSelected = selectedCompetitions.includes(comp.slug);
                  return (
                    <button
                      key={comp.id}
                      onClick={() => handleToggleComp(comp.slug)}
                      className={`p-3 rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer group ${
                        isSelected
                          ? 'bg-emerald-950/80 border-emerald-500 text-white shadow-lg shadow-emerald-950/60 ring-1 ring-emerald-500/50'
                          : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 p-1.5 flex items-center justify-center shrink-0">
                          <img
                            src={comp.logo}
                            alt={comp.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs">{comp.emoji}</span>
                            <span className="text-xs font-bold truncate group-hover:text-emerald-400 transition-colors">
                              {comp.name}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500">{comp.country}</span>
                        </div>
                      </div>

                      <div className="shrink-0 ml-1">
                        {isSelected ? (
                          <div className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full border border-slate-700 group-hover:border-slate-500" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setStep(4)}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{selectedCompetitions.length === 0 ? 'Continuar sem selecionar' : `Continuar (${selectedCompetitions.length})`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* PASSO 4: 📰 O que você quer receber? */}
          {step === 4 && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="text-center space-y-1">
                <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-mono font-bold uppercase">
                  <span>📰 PASSO 4</span>
                </div>
                <h2 className="font-display font-black text-2xl text-white uppercase tracking-tight">
                  Personalize suas notícias
                </h2>
                <p className="text-xs text-slate-400">
                  Selecione seus principais interesses esportivos:
                </p>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto p-1">
                {newsInterestsList.map((interest) => {
                  const isSelected = selectedInterests.includes(interest.id);
                  return (
                    <button
                      key={interest.id}
                      onClick={() => handleToggleInterest(interest.id)}
                      className={`w-full p-3 rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-950/80 border-emerald-500 text-white shadow-md shadow-emerald-950/50'
                          : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-base">{interest.emoji}</span>
                        <span className="text-xs font-bold">{interest.label}</span>
                      </div>
                      <div className="shrink-0">
                        {isSelected ? (
                          <div className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full border border-slate-700" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setStep(5)}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Continuar</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* PASSO 5: 🔔 Quer saber quando acontecer? */}
          {step === 5 && (
            <div className="space-y-5 animate-in fade-in duration-300">
              <div className="text-center space-y-1">
                <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-mono font-bold uppercase">
                  <span>🔔 PASSO 5</span>
                </div>
                <h2 className="font-display font-black text-2xl text-white uppercase tracking-tight">
                  Não perca nenhum momento
                </h2>
                <p className="text-xs text-slate-400">
                  Ative notificações imediatas para seus times favoritos:
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 p-1">
                {[
                  { key: 'goals', label: '⚽ Gols em tempo real', desc: 'Alertas com som' },
                  { key: 'cards', label: '🔴 Cartões vermelhos', desc: 'Faltas graves' },
                  { key: 'matchStart', label: '⏱️ Início dos jogos', desc: 'Apito inicial' },
                  { key: 'matchEnd', label: '🏁 Fim das partidas', desc: 'Resultado final' },
                  { key: 'breakingNews', label: '🚨 Notícias urgentes', desc: 'Plantão do dia' },
                  { key: 'transfers', label: '🔄 Transferências', desc: 'Mercado da bola' }
                ].map((item) => (
                  <div
                    key={item.key}
                    className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-200">{item.label}</p>
                      <p className="text-[10px] text-slate-500">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      defaultChecked
                      className="w-4 h-4 accent-emerald-500 cursor-pointer"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2">
                <button
                  onClick={async () => {
                    await requestPush();
                    if (user) {
                      setStep(7);
                    } else {
                      setStep(6);
                    }
                  }}
                  className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg shadow-emerald-950 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  <span>Ativar Notificações</span>
                </button>

                <button
                  onClick={() => {
                    if (user) {
                      setStep(7);
                    } else {
                      setStep(6);
                    }
                  }}
                  className="w-full py-2.5 rounded-xl text-slate-400 hover:text-white text-xs font-bold transition-colors"
                >
                  Agora não
                </button>
              </div>
            </div>
          )}

          {/* PASSO 6: 👤 Criar conta */}
          {step === 6 && (
            <div className="space-y-5 animate-in fade-in duration-300">
              <div className="text-center space-y-1">
                <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-mono font-bold uppercase">
                  <span>👤 PASSO 6</span>
                </div>
                <h2 className="font-display font-black text-2xl text-white uppercase tracking-tight">
                  Seu futebol está pronto.
                </h2>
                <p className="text-xs text-slate-300 max-w-sm mx-auto">
                  Criamos uma experiência personalizada com base nas suas escolhas. Crie sua conta para salvar seus favoritos em qualquer dispositivo.
                </p>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{authError}</span>
                </div>
              )}

              {authMode === 'options' && (
                <div className="space-y-3 pt-2">
                  {/* Google One-Click */}
                  <button
                    type="button"
                    disabled={submittingAuth}
                    onClick={handleGoogleAuth}
                    className="w-full flex items-center justify-center gap-3 py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-sm transition-all shadow-md active:scale-98 cursor-pointer disabled:opacity-50"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z"
                      />
                    </svg>
                    <span>Continuar com Google</span>
                  </button>

                  {/* Email Button */}
                  <button
                    type="button"
                    onClick={() => setAuthMode('register')}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm transition-all border border-slate-700 cursor-pointer"
                  >
                    <Mail className="w-4 h-4 text-emerald-400" />
                    <span>Continuar com e-mail</span>
                  </button>

                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className="text-xs text-slate-400 hover:text-emerald-400 font-semibold"
                    >
                      Já tenho uma conta →
                    </button>
                  </div>
                </div>
              )}

              {(authMode === 'register' || authMode === 'login') && (
                <form onSubmit={handleEmailAuthSubmit} className="space-y-3.5">
                  {authMode === 'register' && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">Seu Nome</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ex: Carlos Silva"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">E-mail</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu.email@exemplo.com"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">Senha</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingAuth}
                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer mt-1"
                  >
                    {submittingAuth ? 'Conectando...' : authMode === 'register' ? 'Criar Minha Conta' : 'Acessar Conta'}
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => setAuthMode('options')}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      ← Voltar para opções
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* PASSO 7: 🎉 Final */}
          {step === 7 && (
            <div className="space-y-6 text-center animate-in zoom-in-95 duration-300 py-2">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto text-3xl animate-bounce">
                ⚽
              </div>

              <div className="space-y-1.5">
                <h2 className="font-display font-black text-3xl text-white uppercase tracking-tight">
                  Tudo pronto! ⚽
                </h2>
                <p className="text-xs text-emerald-400 font-mono">
                  Seu feed foi personalizado com sucesso para você.
                </p>
              </div>

              {/* Summary Preview Box */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 sm:p-5 text-left space-y-3.5">
                {selectedTeams.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                      ⭐ Seus times ({selectedTeams.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedTeams.map(t => (
                        <span key={t} className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center gap-1">
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>{t}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedCompetitions.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                      🏆 Suas competições ({selectedCompetitions.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedCompetitions.map(c => (
                        <span key={c} className="px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-xs font-bold text-emerald-300">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    📰 Seu feed
                  </span>
                  <p className="text-xs text-slate-300">
                    Notícias, vídeos, estatísticas e jogos em tempo real selecionados especialmente para você.
                  </p>
                </div>
              </div>

              <button
                onClick={handleFinishOnboarding}
                className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-xl shadow-emerald-950 flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-102"
              >
                <span>Entrar no meu feed</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
