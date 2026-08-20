import React, { useState, useEffect } from 'react';
import {
  Trophy,
  MapPin,
  Clock,
  Bell,
  BellOff,
  ChevronLeft,
  Activity,
  BarChart2,
  Users,
  Shield,
  RefreshCw,
  Flame,
  ArrowRight
} from 'lucide-react';
import { Match, Incident, MatchStats, MatchLineups } from '../types';
import { useApp } from '../context/AppContext';
import { getLocalizedIncident, translateCommentary } from '../utils/sportsTranslator';

interface MatchDetailViewProps {
  id: string;
}

export const MatchDetailView: React.FC<MatchDetailViewProps> = ({ id }) => {
  const [match, setMatch] = useState<Match | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [stats, setStats] = useState<MatchStats | null>(null);
  const [lineups, setLineups] = useState<MatchLineups | null>(null);
  const [activeTab, setActiveTab] = useState<'incidents' | 'stats' | 'lineups'>('incidents');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { followedMatches, toggleFollowMatch, navigateTo } = useApp();
  const isFollowed = followedMatches.has(String(id));

  const fetchMatchData = async () => {
    try {
      const [mRes, incRes, statRes, lineRes] = await Promise.all([
        fetch(`/api/match/${id}`),
        fetch(`/api/match/${id}/incidents`),
        fetch(`/api/match/${id}/statistics`),
        fetch(`/api/match/${id}/lineups`)
      ]);

      if (mRes.ok) {
        const mData = await mRes.json();
        setMatch(mData);
      }
      if (incRes.ok) {
        const incData = await incRes.json();
        setIncidents(incData);
      }
      if (statRes.ok) {
        const statData = await statRes.json();
        setStats(statData);
      }
      if (lineRes.ok) {
        const lineData = await lineRes.json();
        setLineups(lineData);
      }
    } catch (e) {
      console.warn('Error loading match detail:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMatchData();
    const interval = setInterval(fetchMatchData, 10000); // 10s auto refresh for live match
    return () => clearInterval(interval);
  }, [id]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchMatchData();
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-6 w-32 bg-slate-800 rounded" />
        <div className="h-64 w-full bg-slate-800 rounded-3xl" />
        <div className="h-96 w-full bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="max-w-xl mx-auto text-center py-16 space-y-4 bg-slate-900 border border-slate-800 rounded-2xl p-8">
        <h2 className="font-display font-black text-2xl text-white">Partida não encontrada</h2>
        <p className="text-xs sm:text-sm text-slate-400">
          O confronto solicitado não foi localizado ou não está mais ativo.
        </p>
        <button
          onClick={() => navigateTo('/ao-vivo')}
          className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs uppercase tracking-wider hover:bg-emerald-400 transition-colors"
        >
          Voltar para Jogos Ao Vivo
        </button>
      </div>
    );
  }

  const isLive = match.status !== 'notstarted' && match.status !== 'scheduled' && match.status !== 'finished';

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Top Back & Refresh */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigateTo('/ao-vivo')}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-emerald-400 transition-colors group cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span>Voltar para Placares Ao Vivo</span>
        </button>

        <button
          onClick={handleManualRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
          <span>Atualizar lance</span>
        </button>
      </div>

      {/* HERO SCOREBOARD */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800 shadow-2xl p-6 sm:p-10">
        {/* Glow ambient background */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -mt-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header: Tournament & Round */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-slate-800/80">
          <div className="flex items-center gap-2 text-xs text-slate-300 font-bold uppercase tracking-wider">
            <Trophy className="w-4 h-4 text-emerald-400" />
            <span>{match.tournament.name}</span>
            {match.round && <span className="text-slate-500 font-mono">• {match.round}</span>}
          </div>

          <div className="flex items-center gap-2">
            {isLive ? (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 border border-red-500/40 text-red-400 text-xs font-bold font-mono">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping inline-block" />
                <span>{match.minute || 'AO VIVO'}</span>
              </div>
            ) : match.status === 'finished' ? (
              <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-400 text-xs font-bold font-mono">
                ENCERRADO
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-bold font-mono">
                {new Date(match.startTimestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}

            {/* Follow Button */}
            <button
              onClick={() => toggleFollowMatch(match.id)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                isFollowed
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-950 font-black'
                  : 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700'
              }`}
            >
              {isFollowed ? <Bell className="w-3.5 h-3.5 fill-slate-950" /> : <BellOff className="w-3.5 h-3.5" />}
              <span>{isFollowed ? 'Acompanhando' : 'Acompanhar Partida'}</span>
            </button>
          </div>
        </div>

        {/* Scoreboard Body */}
        <div className="relative z-10 py-8 grid grid-cols-7 items-center gap-2 sm:gap-6">
          {/* Home Team */}
          <div className="col-span-3 flex flex-col items-center text-center gap-3">
            <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl bg-slate-800/80 border-2 border-slate-700/80 flex items-center justify-center p-3 shadow-xl">
              {match.homeTeam.logo ? (
                <img
                  src={match.homeTeam.logo}
                  alt={match.homeTeam.name}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : (
                <span className="text-2xl font-display font-black text-emerald-400">
                  {match.homeTeam.shortName || match.homeTeam.name.substring(0, 3)}
                </span>
              )}
            </div>
            <div>
              <h2 className="font-display font-black text-lg sm:text-2xl text-white uppercase tracking-tight">
                {match.homeTeam.name}
              </h2>
              <span className="text-xs text-slate-400 font-sans">Mandante</span>
            </div>
          </div>

          {/* Placar Central */}
          <div className="col-span-1 flex flex-col items-center justify-center">
            {match.status === 'notstarted' || match.status === 'scheduled' ? (
              <span className="text-2xl sm:text-4xl font-score font-bold text-slate-600">VS</span>
            ) : (
              <div className="flex items-center justify-center gap-2 sm:gap-4 bg-slate-950/80 px-4 sm:px-6 py-2 sm:py-3 rounded-2xl border border-slate-800 shadow-inner">
                <span className="text-4xl sm:text-6xl font-score font-black text-emerald-400">
                  {match.homeScore.current ?? 0}
                </span>
                <span className="text-lg sm:text-2xl font-bold text-slate-600">:</span>
                <span className="text-4xl sm:text-6xl font-score font-black text-emerald-400">
                  {match.awayScore.current ?? 0}
                </span>
              </div>
            )}
            <span className="text-[11px] font-mono text-slate-400 mt-2">
              {match.statusText}
            </span>
          </div>

          {/* Away Team */}
          <div className="col-span-3 flex flex-col items-center text-center gap-3">
            <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl bg-slate-800/80 border-2 border-slate-700/80 flex items-center justify-center p-3 shadow-xl">
              {match.awayTeam.logo ? (
                <img
                  src={match.awayTeam.logo}
                  alt={match.awayTeam.name}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : (
                <span className="text-2xl font-display font-black text-cyan-400">
                  {match.awayTeam.shortName || match.awayTeam.name.substring(0, 3)}
                </span>
              )}
            </div>
            <div>
              <h2 className="font-display font-black text-lg sm:text-2xl text-white uppercase tracking-tight">
                {match.awayTeam.name}
              </h2>
              <span className="text-xs text-slate-400 font-sans">Visitante</span>
            </div>
          </div>
        </div>

        {/* Stadium venue footer */}
        {match.venue && (
          <div className="relative z-10 pt-4 border-t border-slate-800/80 flex items-center justify-center gap-2 text-xs text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span>{match.venue}</span>
          </div>
        )}
      </div>

      {/* TABS NAVIGATION */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('incidents')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'incidents'
              ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Cronologia de Lances ({incidents.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('stats')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'stats'
              ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>Estatísticas da Partida</span>
        </button>

        <button
          onClick={() => setActiveTab('lineups')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'lineups'
              ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-950'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Escalações & Tática</span>
        </button>
      </div>

      {/* TAB 1: INCIDENTS / TIMELINE */}
      {activeTab === 'incidents' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <h3 className="font-display font-black text-base uppercase tracking-wider text-white">
              EVENTOS DA PARTIDA EM TEMPO REAL
            </h3>
            <span className="text-xs text-emerald-400 font-mono">Deduplicação e verificação ativa</span>
          </div>

          {incidents.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              Nenhum incidente registrado até o momento nesta partida.
            </div>
          ) : (
            <div className="space-y-4">
              {incidents.map((inc) => {
                const isHome = inc.isHome;
                const isGoal = inc.type === 'goal';
                const isYellow = inc.type === 'yellowCard';
                const isRed = inc.type === 'redCard' || inc.type === 'yellowRedCard';
                const isSub = inc.type === 'substitution';

                const localized = getLocalizedIncident(inc, match.homeTeam.name, match.awayTeam.name);

                return (
                  <div
                    key={inc.id}
                    className={`flex items-start sm:items-center gap-4 p-4 rounded-xl border transition-all ${
                      isGoal
                        ? 'bg-emerald-950/40 border-emerald-500/50 shadow-md shadow-emerald-950/30'
                        : isRed
                        ? 'bg-red-950/30 border-red-500/40'
                        : 'bg-slate-950/60 border-slate-800'
                    }`}
                  >
                    {/* Time Minute Pill */}
                    <div className="w-12 text-center shrink-0 mt-0.5 sm:mt-0">
                      <span className="text-xs sm:text-sm font-black font-mono text-emerald-400 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
                        {inc.time}'
                      </span>
                    </div>

                    {/* Incident Icon */}
                    <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-base sm:text-lg shrink-0 mt-0.5 sm:mt-0">
                      {isGoal && '⚽'}
                      {isYellow && '🟨'}
                      {isRed && '🟥'}
                      {isSub && '🔄'}
                      {!isGoal && !isYellow && !isRed && !isSub && '⏱️'}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-bold text-sm text-white">
                          {localized.playerName || (isSub ? `${inc.playerIn?.name || 'Jogador'} (Entra)` : localized.actionTitle)}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          • {localized.teamName || (isHome ? match.homeTeam.name : match.awayTeam.name)}
                        </span>
                      </div>

                      {inc.assist1 && (
                        <p className="text-xs text-emerald-400 mt-0.5">
                          Assistência: <span className="text-slate-200 font-medium">{inc.assist1.name}</span>
                        </p>
                      )}

                      {isSub && inc.playerOut && (
                        <p className="text-xs text-slate-400 mt-0.5">
                          Sai: <span className="text-slate-300 font-medium">{inc.playerOut.name}</span>
                        </p>
                      )}

                      {localized.translatedText && (
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">{localized.translatedText}</p>
                      )}
                    </div>

                    {/* Score at incident if goal */}
                    {isGoal && inc.homeScore !== undefined && (
                      <div className="shrink-0 px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-score text-xl font-bold">
                        {inc.homeScore} x {inc.awayScore}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STATS */}
      {activeTab === 'stats' && stats && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <span className="font-bold text-sm text-slate-300 uppercase">{match.homeTeam.name}</span>
            <h3 className="font-display font-black text-sm uppercase tracking-wider text-white">
              ESTATÍSTICAS DA PARTIDA
            </h3>
            <span className="font-bold text-sm text-slate-300 uppercase">{match.awayTeam.name}</span>
          </div>

          <div className="space-y-5">
            {/* Stat Row Component */}
            {[
              { label: 'Posse de Bola', home: `${stats.possession[0]}%`, away: `${stats.possession[1]}%`, hVal: stats.possession[0], aVal: stats.possession[1] },
              { label: 'Finalizações Totais', home: stats.shotsTotal[0], away: stats.shotsTotal[1], hVal: stats.shotsTotal[0], aVal: stats.shotsTotal[1] },
              { label: 'Finalizações no Gol', home: stats.shotsOnTarget[0], away: stats.shotsOnTarget[1], hVal: stats.shotsOnTarget[0], aVal: stats.shotsOnTarget[1] },
              { label: 'Grandes Chances', home: stats.bigChances[0], away: stats.bigChances[1], hVal: stats.bigChances[0], aVal: stats.bigChances[1] },
              { label: 'Escanteios', home: stats.corners[0], away: stats.corners[1], hVal: stats.corners[0], aVal: stats.corners[1] },
              { label: 'Faltas Cometidas', home: stats.fouls[0], away: stats.fouls[1], hVal: stats.fouls[0], aVal: stats.fouls[1] },
              { label: 'Cartões Amarelos', home: stats.yellowCards[0], away: stats.yellowCards[1], hVal: stats.yellowCards[0], aVal: stats.yellowCards[1] },
              { label: 'Passes Realizados', home: stats.passes[0], away: stats.passes[1], hVal: stats.passes[0], aVal: stats.passes[1] },
              { label: 'Precisão dos Passes', home: `${stats.passAccuracy[0]}%`, away: `${stats.passAccuracy[1]}%`, hVal: stats.passAccuracy[0], aVal: stats.passAccuracy[1] }
            ].map((st, i) => {
              const total = (st.hVal + st.aVal) || 1;
              const hPct = (st.hVal / total) * 100;
              const aPct = (st.aVal / total) * 100;

              return (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-white font-mono">{st.home}</span>
                    <span className="text-slate-400 font-sans">{st.label}</span>
                    <span className="text-white font-mono">{st.away}</span>
                  </div>
                  <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden flex">
                    <div
                      className="bg-emerald-500 h-full transition-all duration-500"
                      style={{ width: `${hPct}%` }}
                    />
                    <div
                      className="bg-cyan-500 h-full transition-all duration-500"
                      style={{ width: `${aPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: LINEUPS */}
      {activeTab === 'lineups' && lineups && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Home Lineup */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h4 className="font-display font-black text-base text-white">{match.homeTeam.name}</h4>
                <span className="text-xs text-slate-400 font-mono">Técnico: {lineups.home.coach}</span>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-mono font-bold text-emerald-400 border border-slate-700">
                {lineups.home.formation}
              </span>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Titulares</span>
              <div className="divide-y divide-slate-800/60">
                {lineups.home.starting.map((p) => (
                  <div key={p.id} className="py-2 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-5 text-slate-500 font-mono font-bold">{p.number}</span>
                      <span className="font-medium text-slate-200">
                        {p.name} {p.captain && '(C)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 font-mono">
                        {p.position}
                      </span>
                      {p.rating && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 font-mono text-[10px] font-bold border border-emerald-500/30">
                          {p.rating}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-800">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Banco de Reservas</span>
              <div className="flex flex-wrap gap-1.5">
                {lineups.home.bench.map((b) => (
                  <span
                    key={b.id}
                    className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-300"
                  >
                    {b.number}. {b.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Away Lineup */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h4 className="font-display font-black text-base text-white">{match.awayTeam.name}</h4>
                <span className="text-xs text-slate-400 font-mono">Técnico: {lineups.away.coach}</span>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-mono font-bold text-cyan-400 border border-slate-700">
                {lineups.away.formation}
              </span>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Titulares</span>
              <div className="divide-y divide-slate-800/60">
                {lineups.away.starting.map((p) => (
                  <div key={p.id} className="py-2 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-5 text-slate-500 font-mono font-bold">{p.number}</span>
                      <span className="font-medium text-slate-200">
                        {p.name} {p.captain && '(C)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 font-mono">
                        {p.position}
                      </span>
                      {p.rating && (
                        <span className="px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 font-mono text-[10px] font-bold border border-cyan-500/30">
                          {p.rating}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-800">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Banco de Reservas</span>
              <div className="flex flex-wrap gap-1.5">
                {lineups.away.bench.map((b) => (
                  <span
                    key={b.id}
                    className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-300"
                  >
                    {b.number}. {b.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
