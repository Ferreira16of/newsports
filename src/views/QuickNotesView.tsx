import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, RefreshCw, Zap } from 'lucide-react';
import type { QuickNote } from '../types';
import { getArticles, getNotes } from '../lib/api';
import { groupNotesByRecency } from '../lib/home';
import FeedTimeline from '../components/FeedTimeline';
import EmptyState from '../components/EmptyState';
import WidgetHeading from '../components/WidgetHeading';

const CATEGORIES: Array<QuickNote['category'] | 'TODAS'> = [
  'TODAS',
  'URGENTE',
  'MERCADO DA BOLA',
  'ESCALAÇÃO',
  'BASTIDORES',
  'SELEÇÃO',
  'INTERNACIONAL',
];

/**
 * Live blog (Flask + Shortcut): toolbar compacta + chips + timeline
 * com trilho de tempo e agrupadores + cartões com mídia larga +
 * URGENTE breakout + pílula "N novas notas".
 */
export default function QuickNotesView() {
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState<string>('TODAS');
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('');
  const [newCount, setNewCount] = useState(0);
  const [latestArticles, setLatestArticles] = useState<Array<{ slug: string; title: string }>>([]);
  const baselineRef = useRef(0);
  const firstLoadRef = useRef(true);

  const fetchNotes = useCallback(async () => {
    try {
      const data = await getNotes();
      setNotes(data);
      setError('');
      setLastUpdated(
        new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      );
      if (firstLoadRef.current) {
        baselineRef.current = data.length;
        firstLoadRef.current = false;
      } else if (data.length > baselineRef.current && window.scrollY > 300) {
        setNewCount(data.length - baselineRef.current);
      } else {
        baselineRef.current = data.length;
      }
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

  // Rail desktop: últimas matérias (3 títulos).
  useEffect(() => {
    getArticles()
      .then((list) => setLatestArticles(list.slice(0, 3).map((a) => ({ slug: a.slug, title: a.title }))))
      .catch(() => undefined);
  }, []);

  const filtered = category === 'TODAS' ? notes : notes.filter((n) => n.category === category);
  const groups = groupNotesByRecency(filtered);

  const categoryCounts = new Map<string, number>();
  for (const n of notes) categoryCounts.set(n.category, (categoryCounts.get(n.category) ?? 0) + 1);

  const goToNew = () => {
    baselineRef.current = notes.length;
    setNewCount(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="notes-layout">
      <div className="notes-main">
        {/* Toolbar compacta: "Plantão" + ponto vivo + atualizado + refresh. */}
        <div className="notes-toolbar">
          <h1>
            <Zap size={18} aria-hidden="true" /> Plantão
          </h1>
          <span className="notes-live-dot" aria-hidden="true" />
          <span className="notes-updated">
            atualiza a cada 15 s{lastUpdated ? ` · ${lastUpdated}` : ''}
          </span>
          <span className="notes-toolbar-spacer" />
          <button
            className="icon-button"
            aria-label="Atualizar feed"
            onClick={() => {
              setRefreshing(true);
              void fetchNotes();
            }}
            type="button"
          >
            <RefreshCw size={15} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
          </button>
        </div>

        {/* Chips de categoria roláveis. */}
        <div className="pill-row notes-chips" role="group" aria-label="Filtrar notas por categoria">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`pill ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
              aria-pressed={category === cat}
            >
              {cat}
              {cat !== 'TODAS' && categoryCounts.get(cat) ? ` (${categoryCounts.get(cat)})` : ''}
            </button>
          ))}
        </div>

        {error && (
          <p className="inline-alert" role="status">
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
          <FeedTimeline groups={groups} leadFirst={false} variant="notes" />
        )}

        {!loading && filtered.length > 0 && (
          <p className="notes-footer">
            {filtered.length} {filtered.length === 1 ? 'nota' : 'notas'}
            {category !== 'TODAS' ? ` em ${category}` : ''} · fonte: redação New Sports
          </p>
        )}
      </div>

      {/* Rail direito (desktop): Categorias + Últimas matérias. */}
      <aside className="notes-rail" aria-label="Categorias e matérias">
        <section className="widget">
          <WidgetHeading eyebrow="Filtrar" title="Categorias" />
          <ul className="widget-list">
            {CATEGORIES.slice(1).map((cat) => (
              <li key={cat}>
                <button
                  type="button"
                  className="widget-list-btn"
                  onClick={() => setCategory(cat)}
                  aria-pressed={category === cat}
                >
                  {cat}
                  <b>{categoryCounts.get(cat) ?? 0}</b>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section className="widget">
          <WidgetHeading eyebrow="Para ler depois" title="Últimas matérias" linkHref="/noticias" linkLabel="Ver todas" />
          {latestArticles.length === 0 ? (
            <p className="widget-empty">Nenhuma matéria publicada ainda.</p>
          ) : (
            <ul className="widget-list">
              {latestArticles.map((a) => (
                <li key={a.slug}>
                  <a href={`/noticias/${encodeURIComponent(a.slug)}`}>{a.title}</a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>

      {/* Pílula "N novas notas" — aparece quando o polling traz notas novas e o usuário rolou. */}
      {newCount > 0 && (
        <button type="button" className="new-notes-pill" onClick={goToNew}>
          <ArrowUp size={14} /> {newCount} {newCount === 1 ? 'nova nota' : 'novas notas'}
        </button>
      )}
    </div>
  );
}
