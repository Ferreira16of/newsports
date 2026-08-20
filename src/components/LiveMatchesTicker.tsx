import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Bell, BellOff, Radio, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Match } from '../types';

export const LiveMatchesTicker: React.FC = () => {
  const { liveMatches, followedMatches, toggleFollowMatch, navigateTo } = useApp();
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -280 : 280;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  if (!liveMatches || liveMatches.length === 0) {
    return null;
  }

  return (
    <div className="bg-slate-950/90 border-b border-slate-800/80 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 flex items-center h-12">
        {/* Live Badge Left Title */}
        <div 
          onClick={() => navigateTo('/ao-vivo')}
          className="flex items-center gap-2 pr-3 border-r border-slate-800 shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
        >
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold font-sans">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping inline-block" />
            <span>AO VIVO</span>
          </div>
          <span className="text-xs font-mono text-slate-400 font-bold hidden sm:inline">
            ({liveMatches.length})
          </span>
        </div>

        {/* Scroll Controls */}
        <button
          onClick={() => scroll('left')}
          className="p-1 text-slate-400 hover:text-white shrink-0 hover:bg-slate-800 rounded transition-colors ml-1 hidden md:block"
          title="Rolar esquerda"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Matches Horizontal Strip */}
        <div
          ref={scrollRef}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-1 px-2 flex-1"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {liveMatches.map((m: Match) => {
            const isFollowed = followedMatches.has(String(m.id)) || followedMatches.has(String(m.externalId));
            const isGoalRecent = m.lastGoalTimestamp && Date.now() - m.lastGoalTimestamp < 20000;

            return (
              <div
                key={m.id}
                className={`flex items-center gap-3 bg-slate-900/90 hover:bg-slate-800/90 border rounded-lg px-3 py-1.5 shrink-0 transition-all cursor-pointer ${
                  isGoalRecent 
                    ? 'border-emerald-500 shadow-md shadow-emerald-500/20 animate-goal-flash' 
                    : 'border-slate-800 hover:border-slate-700'
                }`}
                onClick={() => navigateTo(`/jogo/${m.id}`)}
              >
                {/* Competition / Minute badge */}
                <div className="flex flex-col items-center justify-center min-w-[36px] text-center border-r border-slate-800 pr-2">
                  <span className="text-[10px] font-bold text-red-400 font-mono tracking-tight animate-pulse">
                    {m.minute || m.statusText}
                  </span>
                  <span className="text-[8px] text-slate-500 truncate max-w-[40px] uppercase font-sans">
                    {m.tournament.slug?.substring(0, 4) || 'LIGA'}
                  </span>
                </div>

                {/* Teams & Scores */}
                <div className="flex flex-col gap-1 min-w-[130px] sm:min-w-[145px]">
                  {/* Home Team */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 truncate">
                      {m.homeTeam.logo ? (
                        <img
                          src={m.homeTeam.logo}
                          alt={m.homeTeam.name}
                          className="w-3.5 h-3.5 object-contain shrink-0"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-3.5 h-3.5 rounded-full bg-emerald-950 border border-emerald-500/40 shrink-0" />
                      )}
                      <span className="text-xs font-semibold text-slate-200 truncate font-sans">
                        {m.homeTeam.shortName || m.homeTeam.name}
                      </span>
                    </div>
                    <span className="text-xs font-score font-bold text-white px-1 bg-slate-950/60 rounded">
                      {m.homeScore.current ?? 0}
                    </span>
                  </div>

                  {/* Away Team */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 truncate">
                      {m.awayTeam.logo ? (
                        <img
                          src={m.awayTeam.logo}
                          alt={m.awayTeam.name}
                          className="w-3.5 h-3.5 object-contain shrink-0"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-3.5 h-3.5 rounded-full bg-cyan-950 border border-cyan-500/40 shrink-0" />
                      )}
                      <span className="text-xs font-semibold text-slate-200 truncate font-sans">
                        {m.awayTeam.shortName || m.awayTeam.name}
                      </span>
                    </div>
                    <span className="text-xs font-score font-bold text-white px-1 bg-slate-950/60 rounded">
                      {m.awayScore.current ?? 0}
                    </span>
                  </div>
                </div>

                {/* Follow Quick Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFollowMatch(m.id);
                  }}
                  className={`p-1 rounded-full transition-colors ${
                    isFollowed
                      ? 'text-emerald-400 bg-emerald-950/60 hover:bg-emerald-900/60'
                      : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
                  }`}
                  title={isFollowed ? 'Acompanhando (Notificações Ativas)' : 'Acompanhar Partida'}
                >
                  {isFollowed ? <Bell className="w-3.5 h-3.5 fill-emerald-400" /> : <BellOff className="w-3.5 h-3.5" />}
                </button>
              </div>
            );
          })}
        </div>

        {/* Scroll Right */}
        <button
          onClick={() => scroll('right')}
          className="p-1 text-slate-400 hover:text-white shrink-0 hover:bg-slate-800 rounded transition-colors mr-1 hidden md:block"
          title="Rolar direita"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* View all live */}
        <button
          onClick={() => navigateTo('/ao-vivo')}
          className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 uppercase tracking-wider shrink-0 pl-2 font-sans hidden sm:block"
        >
          Ver Todos →
        </button>
      </div>
    </div>
  );
};
