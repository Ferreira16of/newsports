import React, { useState, useEffect } from 'react';
import { Zap, Clock, ChevronRight, AlertTriangle, Flame } from 'lucide-react';
import { QuickNote } from '../types';
import { useApp } from '../context/AppContext';

export const QuickNotesWidget: React.FC<{ limit?: number }> = ({ limit = 5 }) => {
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [loading, setLoading] = useState(true);
  const { navigateTo } = useApp();

  const fetchNotes = async () => {
    try {
      const res = await fetch('/api/notes');
      if (res.ok) {
        const data = await res.json();
        setNotes(data);
      }
    } catch (e) {
      console.warn('Error fetching notes:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
    const interval = setInterval(fetchNotes, 20000);
    return () => clearInterval(interval);
  }, []);

  const formatRelativeTime = (isoDate: string) => {
    const diffMin = Math.floor((Date.now() - new Date(isoDate).getTime()) / (1000 * 60));
    if (diffMin < 1) return 'agora';
    if (diffMin < 60) return `há ${diffMin} min`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `há ${diffHours}h`;
    return 'ontem';
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display font-black text-sm uppercase tracking-wider text-white flex items-center gap-1.5">
              <span>NOTAS RÁPIDAS</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">Radar 24h em tempo real</span>
          </div>
        </div>

        <button
          onClick={() => navigateTo('/notas')}
          className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 group"
        >
          <span>Ver todas</span>
          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Notes Stream */}
      <div className="divide-y divide-slate-800/60 mt-2">
        {loading ? (
          <div className="py-6 text-center text-xs text-slate-500">Carregando notas...</div>
        ) : notes.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">Nenhuma nota rápida no momento.</div>
        ) : (
          notes.slice(0, limit).map((note) => (
            <div
              key={note.id}
              onClick={() => navigateTo('/notas')}
              className="py-3.5 hover:bg-slate-800/40 px-1 rounded-lg transition-colors cursor-pointer flex gap-3 items-start group"
            >
              {note.imageUrl && (
                <img
                  src={note.imageUrl}
                  alt="Nota"
                  className="w-14 h-14 rounded-lg object-cover shrink-0 border border-slate-800 group-hover:border-emerald-500/40 transition-colors"
                  loading="lazy"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono">
                    {note.category}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-500" />
                    {formatRelativeTime(note.publishedAt)}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 group-hover:text-emerald-300 transition-colors line-clamp-2 leading-relaxed">
                  {note.text}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
