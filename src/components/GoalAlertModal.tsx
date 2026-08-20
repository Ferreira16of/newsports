import React from 'react';
import { Trophy, X, ArrowRight, Flame } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const GoalAlertModal: React.FC = () => {
  const { activeGoalAlert, dismissGoalAlert, navigateTo } = useApp();

  if (!activeGoalAlert || !activeGoalAlert.visible) return null;

  return (
    <div className="fixed top-28 right-4 z-50 max-w-md w-full animate-in slide-in-from-top-4 fade-in duration-300">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border-2 border-emerald-500/80 shadow-2xl shadow-emerald-500/30 p-4 text-white">
        {/* Glow ambient background */}
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-32 h-32 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none" />
        
        {/* Close Button */}
        <button
          onClick={dismissGoalAlert}
          className="absolute top-3 right-3 text-slate-400 hover:text-white bg-slate-950/60 p-1 rounded-full hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3.5">
          {/* Animated Goal Icon */}
          <div className="w-12 h-12 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-display font-black text-xl shrink-0 shadow-lg shadow-emerald-500/40 animate-bounce">
            ⚽
          </div>

          <div className="flex-1 pr-6">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-md border border-emerald-500/40 font-mono">
                GOL CONFIRMADO!
              </span>
              {activeGoalAlert.minute && (
                <span className="text-xs font-mono text-emerald-400 font-bold">
                  {activeGoalAlert.minute}
                </span>
              )}
            </div>

            <h4 className="font-display font-black text-lg text-white mt-1 uppercase tracking-tight">
              {activeGoalAlert.team}
            </h4>

            <div className="flex items-center gap-3 mt-1">
              <span className="text-2xl font-score font-black tracking-wider text-emerald-400">
                {activeGoalAlert.score}
              </span>
              {activeGoalAlert.scorer && (
                <span className="text-xs text-slate-300 font-medium">
                  Autor: <strong className="text-white">{activeGoalAlert.scorer}</strong>
                </span>
              )}
            </div>

            {activeGoalAlert.matchId && (
              <button
                onClick={() => {
                  dismissGoalAlert();
                  navigateTo(`/jogo/${activeGoalAlert.matchId}`);
                }}
                className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:text-emerald-200 group font-sans"
              >
                <span>Acompanhar partida ao vivo</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
