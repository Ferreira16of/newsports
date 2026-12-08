import { useCallback, useEffect, useState } from 'react';
import { Clock, RefreshCw, User, Zap } from 'lucide-react';
import type { QuickNote } from '../types';
import { getNotes } from '../lib/api';
import { timeAgo } from '../lib/format';
import EmptyState from '../components/EmptyState';
import { useDarkPage } from '../components/useDarkPage';

const CATEGORIES: Array<QuickNote['category'] | 'TODAS'> = [
  'TODAS',
  'URGENTE',
  'MERCADO DA BOLA',
  'ESCALAÇÃO',
  'BASTIDORES',
  'SELEÇÃO',
  'INTERNACIONAL',
];

/** Selo da categoria: URGENTE em vermelho semântico, demais em azul. */
function CategoryChip({ category }: { category: QuickNote['category'] }) {
  if (category === 'URGENTE') {
    return (
      <span className="inline-flex items-center gap-1.5 bg-[#ff453a] px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-white">
        <i className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden="true" />
        {category}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 border border-[#635BFF]/40 bg-[#635BFF]/15 px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-[#9ECBFF]">
      {category}
    </span>
  );
}

export default function QuickNotesView() {
  useDarkPage();
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState<string>('TODAS');
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('');

  const fetchNotes = useCallback(async () => {
    try {
      const data = await getNotes();
      setNotes(data);
      setError('');
      setLastUpdated(
        new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível carregar as notas.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchNotes();
    const timer = window.setInterval(fetchNotes, 15000);
    return () => window.clearInterval(timer);
  }, [fetchNotes]);

  const filtered = category === 'TODAS' ? notes : notes.filter((n) => n.category === category);

  return (
    <div className="mx-auto max-w-[850px] text-[#F7F8F8]">
      <div className="border-b border-white/10 py-6">
        <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#9ECBFF]">
          <Zap size={12} className="text-[#7A73FF]" /> Plantão esportivo
        </span>
        <h1 className="mb-2.5 mt-2.5 font-sans text-[clamp(40px,7vw,68px)] font-black uppercase leading-[0.95] tracking-[-0.01em] text-white">
          Notas rápidas
        </h1>
        <p className="m-0 max-w-[620px] text-[15px] text-[#D0D6E0]">
          Atualizações curtas para você acompanhar o que está acontecendo agora.
        </p>
      </div>

      <div className="mb-3.5 mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 flex items-center gap-2 text-[11px] text-[#8A8F98]">
          <i className="h-2 w-2 animate-pulse rounded-full bg-[#ff453a] shadow-[0_0_8px_#ff453a]" aria-hidden="true" />
          Plantão ao vivo · atualiza sozinho a cada 15 s
          {lastUpdated ? ` · última atualização às ${lastUpdated}` : ''}
        </p>
        <button
          className="inline-flex items-center gap-2 border border-white/20 bg-transparent px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#F7F8F8] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
          onClick={() => {
            setRefreshing(true);
            void fetchNotes();
          }}
          type="button"
        >
          <RefreshCw size={14} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
          Atualizar feed
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filtrar notas por categoria">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`shrink-0 cursor-pointer whitespace-nowrap border px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.04em] transition-colors ${
              category === cat
                ? 'border-[#635BFF] bg-[#635BFF] font-extrabold text-white'
                : 'border-white/15 bg-transparent text-[#D0D6E0] hover:border-[#7A73FF] hover:text-[#F7F8F8]'
            }`}
            onClick={() => setCategory(cat)}
            aria-pressed={category === cat}
          >
            {cat}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 border border-[#ff453a]/40 bg-[#ff453a]/10 px-3.5 py-3 text-[12px] text-[#FFD7D4]" role="status">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-4 grid gap-3.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[110px] animate-pulse rounded-lg bg-[#0D1738]" aria-hidden="true" />
          ))}
          <p className="mt-2 text-center text-[12px] text-[#8A8F98]">Carregando o plantão…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={category === 'TODAS' ? 'Nenhuma nota publicada por enquanto' : 'Nenhuma nota nesta categoria'}
            action={
              category !== 'TODAS' ? (
                <button
                  className="inline-flex items-center gap-2 bg-[#635BFF] px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#7A73FF]"
                  type="button"
                  onClick={() => setCategory('TODAS')}
                >
                  Ver todas as notas
                </button>
              ) : (
                <a
                  className="inline-flex items-center gap-2 bg-[#635BFF] px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#7A73FF]"
                  href="/noticias"
                >
                  Ler as últimas notícias
                </a>
              )
            }
          >
            As atualizações curtas do plantão aparecem aqui assim que forem publicadas.
          </EmptyState>
        </div>
      ) : (
        <div className="mt-2">
          {filtered.map((n) => (
            <article
              key={n.id}
              className="grid grid-cols-[96px_1fr] gap-3 border-b border-white/10 py-5 transition-colors last:border-b-0 hover:bg-white/[0.02] md:grid-cols-[170px_1fr] md:gap-[18px]"
            >
              {n.imageUrl ? (
                <img
                  loading="lazy"
                  src={n.imageUrl}
                  alt=""
                  className="h-[84px] w-[96px] rounded-md object-cover md:h-[112px] md:w-[170px]"
                />
              ) : (
                <div
                  className="relative flex h-[84px] w-[96px] items-end overflow-hidden rounded-md bg-[#0D1738] p-2 md:h-[112px] md:w-[170px]"
                  aria-hidden="true"
                >
                  <span className="absolute bottom-0 left-0 top-0 w-1 bg-[#635BFF]" />
                  <span className="pointer-events-none absolute -top-2 right-1 select-none font-sans text-[52px] font-black leading-none text-white/5">
                    NS
                  </span>
                  <span className="relative text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#9ECBFF]">
                    Plantão
                  </span>
                </div>
              )}
              <div>
                <small className="flex flex-wrap items-center gap-2 text-[10px] text-[#8A8F98]">
                  <CategoryChip category={n.category} />
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Clock size={11} /> {timeAgo(n.publishedAt)}
                  </span>
                </small>
                <p className="mb-2 mt-2 text-[14px] font-bold leading-snug text-[#F7F8F8] md:text-[16px]">{n.text}</p>
                <small className="inline-flex items-center gap-1 text-[10px] text-[#8A8F98]">
                  <User size={11} /> Por {n.authorName}
                </small>
              </div>
            </article>
          ))}
          <p className="mt-4 text-[11px] text-[#8A8F98]">
            {filtered.length} {filtered.length === 1 ? 'nota' : 'notas'}
            {category !== 'TODAS' ? ` em ${category}` : ''} · fonte: redação New Sports
          </p>
        </div>
      )}
    </div>
  );
}
