import { useEffect, useMemo, useState } from 'react';
import { Newspaper, Search } from 'lucide-react';
import type { Article } from '../types';
import { getArticles } from '../lib/api';
import { ArticleCard, SkeletonCard } from '../components/ui';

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

export default function NewsListView() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState<string>('Todas');
  const [query, setQuery] = useState('');

  // Lê filtros da URL (?category, ?tag, ?search) ao entrar na página
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('category');
    const search = params.get('search');
    if (cat) setCategory(cat);
    if (search) setQuery(search);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter((a) => `${a.title} ${a.subtitle} ${a.category} ${(a.tags ?? []).join(' ')}`.toLowerCase().includes(q));
  }, [articles, query]);

  return (
    <>
      <div className="page-intro">
        <span className="eyebrow">Reportagens, análises e bastidores</span>
        <h1>Últimas notícias</h1>
        <p>O que acontece no futebol e no esporte, com informação e contexto.</p>
      </div>

      <label className="search-field">
        <Search size={17} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar notícia, time ou competição"
          aria-label="Buscar notícia"
        />
      </label>

      <div className="pill-row" role="group" aria-label="Filtrar por categoria">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`pill ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
            aria-pressed={category === cat}
          >
            {cat}
          </button>
        ))}
      </div>

      {error && (
        <p className="inline-alert" role="status">
          {error}
        </p>
      )}

      {loading ? (
        <div className="article-grid">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 16px' }}>
          <Newspaper size={40} style={{ color: 'var(--color-faint)', marginBottom: 12 }} />
          <p style={{ color: 'var(--color-muted)' }}>Nenhuma matéria encontrada para essa busca.</p>
          <button
            className="btn btn-ghost"
            style={{ marginTop: 16 }}
            onClick={() => {
              setCategory('Todas');
              setQuery('');
            }}
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="article-grid">
          {filtered.map((a) => (
            <ArticleCard key={a.id} article={a} />
          ))}
        </div>
      )}
    </>
  );
}
