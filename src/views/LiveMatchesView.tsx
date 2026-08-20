import React, { useState } from 'react';
import { Radio, Trophy, Search, RefreshCw, Bell, Sparkles, Filter } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LiveMatchCard } from '../components/LiveMatchCard';
import { Match } from '../types';

export const LiveMatchesView: React.FC = () => {
  const { liveMatches, refreshLiveMatches } = useApp();
  const [selectedLeague, setSelectedLeague] = useState<string>('TODAS');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshLiveMatches();
    setRefreshing(false);
  };

  // Group tournaments
  const tournaments = Array.from(new Set(liveMatches.map(m => m.tournament.name)));

  const filteredMatches = liveMatches.filter(m => {
    const matchesLeague = selectedLeague === 'TODAS' || m.tournament.name === selectedLeague;
    const matchesSearch =
      !searchQuery.trim() ||
      m.homeTeam.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.awayTeam.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.tournament.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesLeague && matchesSearch;
  });

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-red-400 text-xs font-mono font-bold uppercase tracking-wider">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping inline-block" />
            <span>CENTRAL DE PLACARES AO VIVO</span>
          </div>
          <h1 className="font-display font-black text-2xl sm:text-4xl text-white uppercase tracking-tight flex items-center gap-3">
            <span>FUTEBOL AO VIVO</span>
            <span className="text-sm px-3 py-1 rounded-full bg-red-500/20 text-red-400 border border-red-500/40 font-mono">
              {liveMatches.length} JOGOS AGORA
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
            Acompanhe gols, cartões, substituições e estatísticas em tempo real via API Sofascore com atualização automática a cada 10 segundos.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 hover:text-white border border-slate-700 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
            <span>Atualizar Agora</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        {/* League selector */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full sm:w-auto pb-1">
          <button
            onClick={() => setSelectedLeague('TODAS')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
              selectedLeague === 'TODAS'
                ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Todas ({liveMatches.length})
          </button>
          {tournaments.map(t => (
            <button
              key={t}
              onClick={() => setSelectedLeague(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
                selectedLeague === t
                  ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar time ou liga..."
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Matches Grid */}
      {filteredMatches.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <Radio className="w-12 h-12 text-slate-600 mx-auto animate-pulse" />
          <h3 className="font-display font-bold text-lg text-white">Nenhuma partida ao vivo encontrada</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Não há jogos em andamento para o filtro selecionado no momento. Consulte o nosso Calendário para ver partidas agendadas e resultados anteriores.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMatches.map((match) => (
            <LiveMatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </div>
  );
};
