import React from 'react';
import { Bell, BellOff, Trophy, MapPin, ChevronRight, Activity } from 'lucide-react';
import { Match } from '../types';
import { useApp } from '../context/AppContext';

interface LiveMatchCardProps {
  match: Match;
}

export const LiveMatchCard: React.FC<LiveMatchCardProps> = ({ match }) => {
  const { followedMatches, toggleFollowMatch, navigateTo } = useApp();
  const isFollowed = followedMatches.has(String(match.id)) || followedMatches.has(String(match.externalId));

  const isLive = match.status !== 'notstarted' && match.status !== 'scheduled' && match.status !== 'finished';

  // Filter goal incidents
  const goals = match.incidents?.filter(i => i.type === 'goal') || [];
  const homeGoals = goals.filter(g => g.isHome);
  const awayGoals = goals.filter(g => !g.isHome);

  return (
    <div
      onClick={() => navigateTo(`/jogo/${match.id}`)}
      className="bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-4 sm:p-5 transition-all duration-200 cursor-pointer shadow-xl flex flex-col justify-between group"
    >
      {/* Top Header: Tournament & Status */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2 truncate">
          <Trophy className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold text-slate-300 truncate uppercase font-sans">
            {match.tournament.name}
          </span>
          {match.round && (
            <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
              • {match.round}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isLive ? (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/20 border border-red-500/40 text-red-400 text-xs font-bold font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping inline-block" />
              <span>{match.minute || 'AO VIVO'}</span>
            </span>
          ) : match.status === 'finished' ? (
            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-xs font-bold font-mono">
              ENCERRADO
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs font-bold font-mono">
              {new Date(match.startTimestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}

          {/* Follow Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleFollowMatch(match.id);
            }}
            className={`p-1.5 rounded-lg border transition-all ${
              isFollowed
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title={isFollowed ? 'Acompanhando (Notificações Ativas)' : 'Acompanhar Partida'}
          >
            {isFollowed ? <Bell className="w-4 h-4 fill-emerald-400" /> : <BellOff className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Teams & Scoreboard */}
      <div className="py-4 grid grid-cols-5 items-center gap-2">
        {/* Home Team */}
        <div className="col-span-2 flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center p-1.5 group-hover:border-emerald-500/40 transition-colors">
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
              <span className="text-xs font-black font-display text-emerald-400">
                {match.homeTeam.shortName || match.homeTeam.name.substring(0, 3)}
              </span>
            )}
          </div>
          <span className="font-display font-bold text-sm text-slate-100 line-clamp-1">
            {match.homeTeam.name}
          </span>
        </div>

        {/* Big Score / VS */}
        <div className="col-span-1 flex flex-col items-center justify-center">
          {match.status === 'notstarted' || match.status === 'scheduled' ? (
            <span className="text-xl font-score font-bold text-slate-500">VS</span>
          ) : (
            <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
              <span className="text-2xl sm:text-3xl font-score font-black text-white">
                {match.homeScore.current ?? 0}
              </span>
              <span className="text-xs font-bold text-slate-600">x</span>
              <span className="text-2xl sm:text-3xl font-score font-black text-white">
                {match.awayScore.current ?? 0}
              </span>
            </div>
          )}
        </div>

        {/* Away Team */}
        <div className="col-span-2 flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center p-1.5 group-hover:border-emerald-500/40 transition-colors">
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
              <span className="text-xs font-black font-display text-cyan-400">
                {match.awayTeam.shortName || match.awayTeam.name.substring(0, 3)}
              </span>
            )}
          </div>
          <span className="font-display font-bold text-sm text-slate-100 line-clamp-1">
            {match.awayTeam.name}
          </span>
        </div>
      </div>

      {/* Goal Scorers Snippet if any */}
      {goals.length > 0 && (
        <div className="pt-2 pb-1 text-[11px] text-slate-400 border-t border-slate-800/60 grid grid-cols-2 gap-2">
          <div className="space-y-0.5 truncate">
            {homeGoals.map((g, idx) => (
              <div key={idx} className="flex items-center gap-1 truncate text-slate-300">
                <span>⚽</span>
                <span>{g.time}'</span>
                <strong className="truncate text-white font-medium">{g.player?.name}</strong>
              </div>
            ))}
          </div>
          <div className="space-y-0.5 truncate text-right">
            {awayGoals.map((g, idx) => (
              <div key={idx} className="flex items-center justify-end gap-1 truncate text-slate-300">
                <strong className="truncate text-white font-medium">{g.player?.name}</strong>
                <span>{g.time}'</span>
                <span>⚽</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer Details */}
      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
        <span className="flex items-center gap-1 truncate">
          <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
          <span className="truncate">{match.venue || 'Estádio Principal'}</span>
        </span>

        <span className="text-emerald-400 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform shrink-0 font-sans">
          <span>Ver lance a lance</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  );
};
