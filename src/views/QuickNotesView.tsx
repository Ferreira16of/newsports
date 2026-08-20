import React, { useState, useEffect } from 'react';
import { Zap, Clock, Filter, RefreshCw, User, Share2 } from 'lucide-react';
import { QuickNote } from '../types';
import { useApp } from '../context/AppContext';

export const QuickNotesView: React.FC = () => {
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('TODOS');
  const [refreshing, setRefreshing] = useState(false);
  const { navigateTo } = useApp();

  const categories = ['TODOS', 'MERCADO DA BOLA', 'URGENTE', 'ESCALAÇÃO', 'BASTIDORES', 'SELEÇÃO'];

  const fetchNotes = async () => {
    try {
      let endpoint = '/api/notes';
      if (selectedCategory !== 'TODOS') {
        endpoint += `?category=${encodeURIComponent(selectedCategory)}`;
      }
      const res = await fetch(endpoint);
      if (res.ok) {
        const data = await res.json();
        setNotes(data);
      }
    } catch (e) {
      console.warn('Error fetching notes:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotes();
    const interval = setInterval(fetchNotes, 15000);
    return () => clearInterval(interval);
  }, [selectedCategory]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchNotes();
  };

  const formatRelativeTime = (isoDate: string) => {
    const diffMin = Math.floor((Date.now() - new Date(isoDate).getTime()) / (1000 * 60));
    if (diffMin < 1) return 'Agora mesmo';
    if (diffMin < 60) return `Há ${diffMin} min`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `Há ${diffHours}h`;
    return new Date(isoDate).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider">
            <Zap className="w-4 h-4 animate-pulse" />
            <span>RADAR EM TEMPO REAL</span>
          </div>
          <h1 className="font-display font-black text-2xl sm:text-4xl text-white uppercase tracking-tight">
            NOTAS RÁPIDAS
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-lg">
            Flashes informativos instantâneos, apurações em andamento e atualizações de última hora.
          </p>
        </div>

        <button
          onClick={handleManualRefresh}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 hover:text-white border border-slate-700 transition-all self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
          <span>Atualizar Feed</span>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === cat
                ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-950'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Notes Timeline Stream */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-900 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 text-sm">
          Nenhuma nota rápida encontrada para esta categoria.
        </div>
      ) : (
        <div className="space-y-4">
          {notes.map((note) => (
            <div
              key={note.id}
              className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-5 transition-all shadow-lg flex flex-col sm:flex-row gap-4 items-start"
            >
              {note.imageUrl && (
                <div className="w-full sm:w-40 sm:h-28 rounded-xl overflow-hidden bg-slate-800 shrink-0 border border-slate-800">
                  <img
                    src={note.imageUrl}
                    alt="Nota Imagem"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              )}

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
                    {note.category}
                  </span>

                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>{formatRelativeTime(note.publishedAt)}</span>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-slate-100 font-medium leading-relaxed">
                  {note.text}
                </p>

                <div className="pt-2 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/60">
                  <span className="flex items-center gap-1.5 text-slate-400 font-mono">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    {note.authorName}
                  </span>

                  <button
                    onClick={() => {
                      if (navigator.clipboard) {
                        navigator.clipboard.writeText(note.text);
                      }
                    }}
                    className="hover:text-white flex items-center gap-1 text-[11px] text-slate-400"
                    title="Copiar texto"
                  >
                    <Share2 className="w-3 h-3" />
                    Copiar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
