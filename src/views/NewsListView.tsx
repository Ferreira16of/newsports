import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Article } from '../types';
import { getArticles } from '../lib/api';
import { groupFeedItems, toFeedItems } from '../lib/home';
import { openSearchPalette } from '../components/SearchPalette';
import CompetitionChips, { type ChipItem } from '../components/CompetitionChips';
import FeedTimeline from '../components/FeedTimeline';
import EmptyState from '../components/EmptyState';

const CATEGORIES: Array<Article['category'] | 'Todas'> = [
  'Todas',
  'Futebol Brasileiro',
  'Internacional',
  'Mercado da Bola',
  'Champions League',
  'Libertadores',
  'Seleção',
  'Geral',
];

type Period = 'today' | 'week' | 'all';

const PERIODS: Array<{ key: Period; label: string }> = [
  { key: 'today', label: 'Hoje' },
  { key: 'week', label: 'Esta semana' },
  { key: 'all', label: 'Todas' },
];

function readParams(): { category: string; period: Period; search: string } {
  const params = new URLSearchParams(window.location.search);
  const cat = params.get('category') || 'Todas';
  const periodRaw = params.get('period');
  const period: Period = periodRaw === 'today' || periodRaw === 'week' ? periodRaw : 'all';
  return { category: CATEGORIES.includes(cat as Article['category']) ? cat : 'Todas', period, search: params.get('search') || '' };
}

/**
 * Feed cronológico denso: toolbar compacta + círculos de categoria +
 * abas de tempo + FeedTimeline com agrupadores + lead-dentro-do-feed
 * + rail desktop ("Destaques da redação" com featured: true).
 */
export default function NewsListView() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [allArticles, setAllArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState<string>(() => readParams().category);
  const [period, setPeriod] = useState<Period>(() => readParams().period);
  const [query, setQuery] = useState<string>(() => readParams().search);

  // Sincroniza com a URL quando a navegação muda (sidebar, paleta, tags).
  useEffect(() => {
    const sync = () => {
      const p = readParams();
      setCategory(p.category);
      setPeriod(p.period);
      setQuery(p.search);
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const syncUrl = (next: { category?: string; period?: Period; search?: string }) => {
    const params = new URLSearchParams();
    const cat = next.category ?? category;
    const per = next.period ?? period;
    const q = next.search ?? query;
    if (cat !== 'Todas') params.set('category', cat);
    if (per !== 'all') params.set('period', per);
    if (q.trim()) params.set('search', q.trim());
    const qs = params.toString();
    window.history.replaceState({}, '', `/noticias${qs ? `?${qs}` : ''}`);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getArticles({
          category: category !== 'Todas' ? category : undefined,
          search: query.trim() || undefined,
        });
        if (active) setArticles(data);
      } catch (e) {
        if (active) {
          setArticles([]);
          setError(e instanceof Error ? e.message : 'Não foi possível carregar as notícias.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [category, query]);

  // Contagens do rail: precisam de todas as matérias, sem o filtro atual.
  useEffect(() => {
    let active = true;
    getArticles()
      .then((data) => {
        if (active) setAllArticles(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (period === 'all') return articles;
    const now = Date.now();
    const cutoff = period === 'today' ? now - 24 * 60 * 60 * 1000 : now - 7 * 24 * 60 * 60 * 1000;
    return articles.filter((a) => {
      const ms = new Date(a.publishedAt).getTime();
      if (Number.isNaN(ms)) return true;
      if (period === 'today') {
        const d = new Date(ms);
        const n = new Date(now);
        return d.toDateString() === n.toDateString();
      }
      return ms >= cutoff;
    });
  }, [articles, period]);

  const groups = useMemo(() => groupFeedItems(toFeedItems(filtered, []), 50), [filtered]);

  const chipItems: ChipItem[] = useMemo(
    () => [
      { key: 'Todas', label: 'Todas', kind: 'all' },
      ...CATEGORIES.slice(1).map((c) => ({ key: c, label: c === 'Futebol Brasileiro' ? 'Brasileirão' : c, kind: 'competition' as const })),
    ],
    [],
  );

  const featured = useMemo(() => allArticles.filter((a) => a.featured).slice(0, 5), [allArticles]);
  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of allArticles) map.set(a.category, (map.get(a.category) ?? 0) + 1);
    return map;
  }, [allArticles]);

  const changeCategory = (cat: string) => {
    setCategory(cat);
    syncUrl({ category: cat });
  };
  const changePeriod = (p: Period) => {
    setPeriod(p);
    syncUrl({ period: p });
  };
  const clearFilters = () => {
    setCategory('Todas');
    setPeriod('all');
    setQuery('');
    window.history.replaceState({}, '', '/noticias');
  };

  return (
    <div className="news-layout">
      <div className="news-main">
        {/* Toolbar compacta: título pequeno + busca (paleta) + contador. */}
        <div className="news-toolbar">
          <h1>Notícias</h1>
          <span className="news-count">
            {loading ? 'Carregando…' : `${filtered.length} ${filtered.length === 1 ? 'matéria' : 'matérias'}`}
          </span>
          <span className="news-toolbar-spacer" />
          <button type="button" className="icon-button" onClick={openSearchPalette} aria-label="Buscar notícias">
            <Search size={16} />
          </button>
        </div>

        {/* Fileira de círculos de categoria. */}
        <CompetitionChips items={chipItems} active={category} onSelect={changeCategory} ariaLabel="Filtrar por categoria" />

        {/* Abas de tempo. */}
        <div className="segmented news-periods" role="group" aria-label="Filtrar por período">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`segmented-btn ${period === p.key ? 'active' : ''}`}
              onClick={() => changePeriod(p.key)}
              aria-pressed={period === p.key}
            >
              {p.label}
            </button>
          ))}
        </div>

        {error && (
          <p className="inline-alert" role="status">
            {error}
          </p>
        )}

        {loading ? (
          <div className="mt-6">
            <div className="mb-3 h-[130px] animate-pulse rounded bg-[#0D1738]" aria-hidden="true" />
            <div className="mb-3 h-[130px] animate-pulse rounded bg-[#0D1738]" aria-hidden="true" />
            <div className="mb-3 h-[130px] animate-pulse rounded bg-[#0D1738]" aria-hidden="true" />
            <p className="mt-4 text-center text-[12px] text-[#8A8F98]">Carregando as notícias…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="Nenhuma matéria encontrada"
              action={
                <button
                  className="inline-flex items-center gap-2 bg-[#635BFF] px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#7A73FF]"
                  type="button"
                  onClick={clearFilters}
                >
                  Limpar filtros
                </button>
              }
            >
              Nada corresponde a essa busca, categoria ou período. Limpe os filtros para ver todas as notícias.
            </EmptyState>
          </div>
        ) : (
          <FeedTimeline groups={groups} />
        )}
      </div>

      {/* Rail direito (desktop): Destaques da redação + Categorias. */}
      <aside className="news-rail" aria-label="Destaques e categorias">
        <section className="widget">
          <h2 className="widget-title">Destaques da redação</h2>
          {featured.length === 0 ? (
            <p className="widget-empty">Nenhum destaque da redação no momento.</p>
          ) : (
            <ul className="widget-list">
              {featured.map((a) => (
                <li key={a.id}>
                  <a href={`/noticias/${encodeURIComponent(a.slug)}`}>
                    {a.title}
                    <b>{a.category}</b>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="widget">
          <h2 className="widget-title">Categorias</h2>
          <ul className="widget-list">
            {CATEGORIES.slice(1).map((cat) => (
              <li key={cat}>
                <a href={`/noticias?category=${encodeURIComponent(cat)}`}>
                  {cat}
                  <b>{categoryCounts.get(cat) ?? 0}</b>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
