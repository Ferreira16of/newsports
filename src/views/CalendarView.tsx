import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Trophy, Clock, Filter, MapPin } from 'lucide-react';
import { Match } from '../types';
import { LiveMatchCard } from '../components/LiveMatchCard';
import { useApp } from '../context/AppContext';

export const CalendarView: React.FC = () => {
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LIVE' | 'FINISHED' | 'SCHEDULED'>('ALL');
  const { navigateTo } = useApp();

  const fetchCalendar = async (dateStr: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/calendar?date=${dateStr}`);
      if (res.ok) {
        const data = await res.json();
        setMatches(data);
      }
    } catch (e) {
      console.warn('Error loading calendar:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendar(selectedDate);
  }, [selectedDate]);

  // Navigate day by offset
  const shiftDay = (days: number) => {
    const current = new Date(selectedDate + 'T12:00:00Z');
    current.setDate(current.getDate() + days);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  // Preset dates
  const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const filteredMatches = matches.filter((m) => {
    if (statusFilter === 'LIVE') {
      return m.status !== 'notstarted' && m.status !== 'scheduled' && m.status !== 'finished';
    }
    if (statusFilter === 'FINISHED') {
      return m.status === 'finished';
    }
    if (statusFilter === 'SCHEDULED') {
      return m.status === 'notstarted' || m.status === 'scheduled';
    }
    return true;
  });

  // Group by tournament
  const groupedByTournament: { [name: string]: Match[] } = {};
  for (const m of filteredMatches) {
    const tName = m.tournament.name || 'Outras Ligas';
    if (!groupedByTournament[tName]) {
      groupedByTournament[tName] = [];
    }
    groupedByTournament[tName].push(m);
  }

  const formattedDateTitle = new Date(selectedDate + 'T12:00:00Z').toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider">
            <CalendarIcon className="w-4 h-4" />
            <span>AGENDA COMPLETA DO FUTEBOL</span>
          </div>
          <h1 className="font-display font-black text-2xl sm:text-4xl text-white uppercase tracking-tight">
            CALENDÁRIO DE JOGOS
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
            Consulte placares anteriores, jogos de hoje e confrontos futuros em todas as ligas mundiais.
          </p>
        </div>

        {/* Date Controls */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-1">
            <button
              onClick={() => shiftDay(-1)}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              title="Dia anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="px-3 py-1 text-xs font-bold text-slate-200 font-mono">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-white focus:outline-none cursor-pointer"
              />
            </div>

            <button
              onClick={() => shiftDay(1)}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              title="Próximo dia"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Day Presets & Status Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Preset Days */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full sm:w-auto">
          <button
            onClick={() => setSelectedDate(yesterdayStr)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              selectedDate === yesterdayStr
                ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Ontem
          </button>
          <button
            onClick={() => setSelectedDate(todayStr)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              selectedDate === todayStr
                ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Hoje
          </button>
          <button
            onClick={() => setSelectedDate(tomorrowStr)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              selectedDate === tomorrowStr
                ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Amanhã
          </button>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-bold w-full sm:w-auto justify-center">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              statusFilter === 'ALL' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Todos
          </button>
          <button
            onClick={() => setStatusFilter('LIVE')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 ${
              statusFilter === 'LIVE' ? 'bg-red-500/20 text-red-400' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            Ao Vivo
          </button>
          <button
            onClick={() => setStatusFilter('FINISHED')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              statusFilter === 'FINISHED' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Finalizados
          </button>
          <button
            onClick={() => setStatusFilter('SCHEDULED')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              statusFilter === 'SCHEDULED' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Agendados
          </button>
        </div>
      </div>

      {/* Date Header */}
      <div className="pb-2 border-b border-slate-800 flex items-center justify-between">
        <h2 className="font-display font-black text-lg text-white capitalize">
          {formattedDateTitle}
        </h2>
        <span className="text-xs text-slate-400 font-mono">
          {filteredMatches.length} partidas encontradas
        </span>
      </div>

      {/* Matches Grouped by League */}
      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-slate-900 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : Object.keys(groupedByTournament).length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 text-sm">
          Nenhuma partida encontrada para esta data com os filtros selecionados.
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedByTournament).map(([tournamentName, leagueMatches]) => (
            <div key={tournamentName} className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-800/80">
                <Trophy className="w-4 h-4 text-emerald-400" />
                <h3 className="font-display font-bold text-sm sm:text-base text-emerald-400 uppercase tracking-wider">
                  {tournamentName}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {leagueMatches.map((m) => (
                  <LiveMatchCard key={m.id} match={m} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
