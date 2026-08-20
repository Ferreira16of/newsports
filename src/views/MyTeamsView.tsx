import React, { useState, useEffect } from 'react';
import { Heart, Bell, Volume2, VolumeX, Shield, Trophy, Check, Plus, Trash2, Radio, User, CloudCheck, Sparkles, LogIn } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { LiveMatchCard } from '../components/LiveMatchCard';

export const MyTeamsView: React.FC = () => {
  const {
    followedTeams,
    toggleFollowTeam,
    followedMatches,
    liveMatches,
    preferences,
    updatePreferences,
    requestPush,
    navigateTo
  } = useApp();

  const { user, profile, openAuthModal, updateFavorites } = useAuth();

  const [newTeamInput, setNewTeamInput] = useState('');

  // Sync favorites to cloud profile if logged in
  useEffect(() => {
    if (user && profile) {
      const currentTeams = Array.from(followedTeams);
      // Sync if distinct
      if (JSON.stringify(currentTeams.sort()) !== JSON.stringify([...profile.favoriteTeams].sort())) {
        updateFavorites(currentTeams);
      }
    }
  }, [followedTeams, user]);

  const popularClubs = [
    { name: 'Palmeiras', slug: 'palmeiras', state: 'SP', logo: 'https://api.sofascore.app/api/v1/team/1963/image' },
    { name: 'Flamengo', slug: 'flamengo', state: 'RJ', logo: 'https://api.sofascore.app/api/v1/team/5981/image' },
    { name: 'Corinthians', slug: 'corinthians', state: 'SP', logo: 'https://api.sofascore.app/api/v1/team/1957/image' },
    { name: 'São Paulo', slug: 'sao-paulo', state: 'SP', logo: 'https://api.sofascore.app/api/v1/team/1981/image' },
    { name: 'Santos', slug: 'santos', state: 'SP', logo: 'https://api.sofascore.app/api/v1/team/1968/image' },
    { name: 'Grêmio', slug: 'gremio', state: 'RS', logo: 'https://api.sofascore.app/api/v1/team/5926/image' },
    { name: 'Internacional', slug: 'internacional', state: 'RS', logo: 'https://api.sofascore.app/api/v1/team/1966/image' },
    { name: 'Atlético-MG', slug: 'atletico-mg', state: 'MG', logo: 'https://api.sofascore.app/api/v1/team/1977/image' },
    { name: 'Cruzeiro', slug: 'cruzeiro', state: 'MG', logo: 'https://api.sofascore.app/api/v1/team/1954/image' },
    { name: 'Botafogo', slug: 'botafogo', state: 'RJ', logo: 'https://api.sofascore.app/api/v1/team/1958/image' },
    { name: 'Vasco', slug: 'vasco', state: 'RJ', logo: 'https://api.sofascore.app/api/v1/team/1974/image' },
    { name: 'Fluminense', slug: 'fluminense', state: 'RJ', logo: 'https://api.sofascore.app/api/v1/team/1961/image' },
    { name: 'Bahia', slug: 'bahia', state: 'BA', logo: 'https://api.sofascore.app/api/v1/team/1955/image' },
    { name: 'Fortaleza', slug: 'fortaleza', state: 'CE', logo: 'https://api.sofascore.app/api/v1/team/2020/image' },
    { name: 'Real Madrid', slug: 'real-madrid', state: 'ESP', logo: 'https://api.sofascore.app/api/v1/team/2829/image' },
    { name: 'Barcelona', slug: 'barcelona', state: 'ESP', logo: 'https://api.sofascore.app/api/v1/team/2817/image' },
    { name: 'Manchester City', slug: 'man-city', state: 'ENG', logo: 'https://api.sofascore.app/api/v1/team/17/image' },
    { name: 'Liverpool', slug: 'liverpool', state: 'ENG', logo: 'https://api.sofascore.app/api/v1/team/44/image' },
    { name: 'Arsenal', slug: 'arsenal', state: 'ENG', logo: 'https://api.sofascore.app/api/v1/team/42/image' },
    { name: 'Bayern de Munique', slug: 'bayern', state: 'GER', logo: 'https://api.sofascore.app/api/v1/team/2569/image' }
  ];

  const handleAddCustomTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTeamInput.trim()) {
      toggleFollowTeam(newTeamInput.trim());
      setNewTeamInput('');
    }
  };

  const followedMatchesList = liveMatches.filter(
    m => followedMatches.has(String(m.id)) || followedMatches.has(String(m.externalId))
  );

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* User Sync Status Banner */}
      {user ? (
        <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {profile?.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName || 'Usuário'}
                className="w-10 h-10 rounded-full object-cover border border-emerald-500"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                <User className="w-5 h-5" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-white">{profile?.displayName || 'Torcedor'}</p>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <Sparkles className="w-3 h-3" /> Sincronizado na Nuvem
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Suas preferências e clubes favoritos estão salvos e sincronizados com a sua conta.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-bold">
              <User className="w-4 h-4" />
              <span>SINCRONIZAÇÃO ENTRE DISPOSITIVOS</span>
            </div>
            <p className="text-sm font-bold text-white">Salve seus times e receba alertas onde estiver</p>
            <p className="text-xs text-slate-400">
              Faça login com sua conta do Google ou e-mail para manter seus clubes favoritos salvos permanentemente.
            </p>
          </div>
          <button
            onClick={() => openAuthModal('login')}
            className="shrink-0 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Fazer Login / Cadastrar</span>
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider">
            <Heart className="w-4 h-4 text-emerald-400 fill-emerald-400" />
            <span>CENTRAL DE TIMES & PREFERÊNCIAS</span>
          </div>
          <h1 className="font-display font-black text-2xl sm:text-4xl text-white uppercase tracking-tight">
            MEUS CLUBES & ALERTAS
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
            Escolha os seus times do coração para receber notificações personalizadas de gols, cartões, notas de vestiário e notícias de mercado.
          </p>
        </div>

        <button
          onClick={requestPush}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-lg shadow-emerald-950 transition-all cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          <span>Ativar Notificações Web</span>
        </button>
      </div>

      {/* Preferences Controls Box */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <h3 className="font-display font-black text-base uppercase text-white tracking-wider pb-3 border-b border-slate-800">
          CONFIGURAÇÕES DE SOM E AVISOS
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {/* Sound Toggle */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                {preferences.sound ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-slate-500" />}
              </div>
              <div>
                <p className="font-bold text-xs text-white">Efeitos Sonoros</p>
                <p className="text-[11px] text-slate-400">Som de apito e comemoração</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.sound}
              onChange={(e) => updatePreferences({ sound: e.target.checked })}
              className="w-5 h-5 accent-emerald-500 cursor-pointer"
            />
          </div>

          {/* Goal Alerts */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-display font-bold">
                ⚽
              </div>
              <div>
                <p className="font-bold text-xs text-white">Gols ao Vivo</p>
                <p className="text-[11px] text-slate-400">Modal e push imediato</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.goals}
              onChange={(e) => updatePreferences({ goals: e.target.checked })}
              className="w-5 h-5 accent-emerald-500 cursor-pointer"
            />
          </div>

          {/* Cards & Subs */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                🟨
              </div>
              <div>
                <p className="font-bold text-xs text-white">Cartões e Subs</p>
                <p className="text-[11px] text-slate-400">Alertas de faltas graves</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.cards}
              onChange={(e) => updatePreferences({ cards: e.target.checked })}
              className="w-5 h-5 accent-emerald-500 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Followed Clubs Selection */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h3 className="font-display font-black text-base uppercase text-white tracking-wider">
              SELECIONE SEUS CLUBES FAVORITOS
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              {followedTeams.size} clubes favoritados no momento
            </span>
          </div>

          {/* Custom Club Input */}
          <form onSubmit={handleAddCustomTeam} className="flex gap-2">
            <input
              type="text"
              value={newTeamInput}
              onChange={(e) => setNewTeamInput(e.target.value)}
              placeholder="Adicionar outro clube..."
              className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar</span>
            </button>
          </form>
        </div>

        {/* Popular Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {popularClubs.map((club) => {
            const isFollowed = followedTeams.has(club.name);

            return (
              <button
                key={club.slug}
                onClick={() => toggleFollowTeam(club.name)}
                className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                  isFollowed
                    ? 'bg-emerald-950/60 border-emerald-500/80 text-white shadow-md shadow-emerald-950 ring-1 ring-emerald-500/40'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-6 h-6 rounded-full bg-slate-900 border border-slate-800 p-0.5 flex items-center justify-center shrink-0">
                    <img
                      src={club.logo}
                      alt={club.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <span className="font-bold text-xs truncate">{club.name}</span>
                </div>

                <div className="flex items-center gap-1 shrink-0 ml-1">
                  <span className="text-[10px] text-slate-500 font-mono">{club.state}</span>
                  {isFollowed && <Check className="w-4 h-4 text-emerald-400" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Partidas em Acompanhamento Ativo */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-red-400 animate-pulse" />
            <h3 className="font-display font-black text-lg text-white uppercase tracking-tight">
              PARTIDAS EM ACOMPANHAMENTO ATIVO ({followedMatchesList.length})
            </h3>
          </div>
        </div>

        {followedMatchesList.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm space-y-2">
            <p>Você ainda não está acompanhando nenhuma partida ao vivo no momento.</p>
            <p className="text-xs text-slate-500">
              Clique no ícone de sino 🔔 em qualquer jogo para receber alertas sonoros e notificações de gols.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {followedMatchesList.map((match) => (
              <LiveMatchCard key={match.id} match={match} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
