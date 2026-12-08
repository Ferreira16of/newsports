import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { Article } from '../types';
import { getArticles } from '../lib/api';
import { formatDateTime } from '../lib/format';
import ArticleCover from '../components/ArticleCover';
import EmptyState from '../components/EmptyState';
import { useDarkPage } from '../components/useDarkPage';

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

/** Linha de feed editorial (Feedly/Medium): meta azul, título branco, subtítulo, miniatura à direita, hairline. */
function NewsFeedRow({ article }: { article: Article }) {
  const hasImage = Boolean(article.coverImage);
  return (
    <a
      href={`/noticias/${encodeURIComponent(article.slug)}`}
      className="group grid grid-cols-[minmax(0,1fr)_96px] items-start gap-3 border-b border-white/10 py-6 transition-colors first:pt-2 hover:bg-white/[0.02] md:grid-cols-[minmax(0,1fr)_160px] md:gap-6"
    >
      <div>
        <small className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#9ECBFF]">
          {article.category} · {formatDateTime(article.publishedAt)}
        </small>
        <h3 className="mb-1.5 mt-2 font-sans text-[19px] font-bold leading-snug text-[#F7F8F8] transition-colors group-hover:text-[#7A73FF] md:text-[24px] md:leading-[1.25]">
          {article.title}
        </h3>
        <p className="m-0 line-clamp-2 text-[15px] leading-relaxed text-[#D0D6E0]">{article.subtitle}</p>
        <span className="mt-3 flex items-center gap-3 text-[12px] text-[#8A8F98]">
          {article.readingTime ? <span>{article.readingTime} min de leitura</span> : null}
          <span className="inline-flex items-center gap-1 font-bold text-[#7A73FF]">
            Ler matéria <ArrowRight size={12} />
          </span>
        </span>
      </div>
      <span className="block h-[84px] w-[96px] shrink-0 overflow-hidden rounded-md md:h-[107px] md:w-[160px]" aria-hidden="true">
        {hasImage ? (
          <img
            loading="lazy"
            src={article.coverImage}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <ArticleCover article={article} showTitle={false} className="min-h-[84px] md:min-h-[107px]" />
        )}
      </span>
    </a>
  );
}

/** Manchete em destaque: só aparece sem filtro/busca, com a matéria mais recente. */
function FeaturedArticle({ article }: { article: Article }) {
  const hasImage = Boolean(article.coverImage);
  return (
    <a
      href={`/noticias/${encodeURIComponent(article.slug)}`}
      className="group mb-2 grid gap-6 border-b-2 border-[#635BFF] pb-8 md:grid-cols-2"
    >
      <div>
        <small className="block text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9ECBFF]">
          Manchete · {article.category}
        </small>
        <h2 className="mb-3 mt-3 font-sans text-[clamp(28px,4.5vw,44px)] font-black uppercase leading-[0.98] tracking-[-0.01em] text-white transition-colors group-hover:text-[#7A73FF]">
          {article.title}
        </h2>
        <p className="m-0 font-serif text-[18px] leading-[1.45] text-[#D0D6E0] md:text-[20px]">{article.subtitle}</p>
        <span className="mt-4 flex flex-wrap items-center gap-3 text-[12px] text-[#8A8F98]">
          {formatDateTime(article.publishedAt)}
          {article.readingTime ? <span>· {article.readingTime} min de leitura</span> : null}
          <span className="inline-flex items-center gap-1 font-extrabold uppercase tracking-[0.06em] text-[#7A73FF]">
            Ler matéria <ArrowRight size={13} />
          </span>
        </span>
      </div>
      <div className="min-h-[220px] overflow-hidden rounded-lg md:min-h-[300px]">
        {hasImage ? (
          <img
            loading="lazy"
            src={article.coverImage}
            alt=""
            className="h-full max-h-[340px] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <ArticleCover article={article} className="min-h-[220px] md:min-h-[300px]" />
        )}
      </div>
    </a>
  );
}

export default function NewsListView() {
  useDarkPage();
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

  const isUnfiltered = category === 'Todas' && !query.trim();
  const [featured, ...rest] = isUnfiltered ? filtered : [];
  const rows = isUnfiltered ? rest : filtered;

  return (
    <div className="text-[#F7F8F8]">
      <div className="border-b border-white/10 py-6">
        <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#9ECBFF]">
          Reportagens, análises e bastidores
        </span>
        <h1 className="mb-2.5 mt-2.5 font-sans text-[clamp(40px,7vw,68px)] font-black uppercase leading-[0.95] tracking-[-0.01em] text-white">
          Últimas notícias
        </h1>
        <p className="m-0 max-w-[620px] text-[15px] text-[#D0D6E0]">
          O que acontece no futebol e no esporte, com informação e contexto.
        </p>
      </div>

      <label className="mb-6 mt-6 flex max-w-[560px] items-center gap-3 border border-white/15 bg-[#0D1738] px-4 py-3 text-[#8A8F98] transition-colors focus-within:border-[#7A73FF]">
        <Search size={17} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar notícia, time ou competição"
          aria-label="Buscar notícia"
          className="w-full border-0 bg-transparent text-[#F7F8F8] outline-none placeholder:text-[#8A8F98]"
        />
      </label>

      <div className="flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filtrar por categoria">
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
                onClick={() => {
                  setCategory('Todas');
                  setQuery('');
                }}
              >
                Limpar filtros
              </button>
            }
          >
            Nada corresponde a essa busca ou categoria. Limpe os filtros para ver todas as notícias.
          </EmptyState>
        </div>
      ) : (
        <div className="mt-6">
          {featured ? <FeaturedArticle article={featured} /> : null}
          {rows.map((a) => (
            <NewsFeedRow key={a.id} article={a} />
          ))}
          {filtered.length > 0 && (
            <p className="mt-4 text-[11px] text-[#8A8F98]">
              {filtered.length} {filtered.length === 1 ? 'matéria' : 'matérias'}
              {category !== 'Todas' ? ` em ${category}` : ''}
              {query.trim() ? ` para “${query.trim()}”` : ''}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
