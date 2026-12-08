import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUp, Check, ChevronLeft, Copy, Share2, Tag } from 'lucide-react';
import type { Article } from '../types';
import { getArticle, getArticles, errorMessage } from '../lib/api';
import { selectRelated } from '../lib/home';
import { formatDateTime } from '../lib/format';
import { ARTICLE_BODY_CSS, extractHeadings, renderBody } from '../lib/articleBody';
import ArticleCover from '../components/ArticleCover';
import EmptyState from '../components/EmptyState';
import StickyActionBar from '../components/StickyActionBar';

const SITE_TITLE = 'New Sports — Notícias, placares ao vivo e futebol em tempo real';

function setMeta(property: string, content: string, attr: 'property' | 'name' = 'property') {
  let el = document.querySelector(`meta[${attr}="${property}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, property);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** Cartão compacto de matéria relacionada (tira horizontal). */
function RelatedCard({ article }: { article: Article }) {
  const hasImage = Boolean(article.coverImage);
  return (
    <a
      href={`/noticias/${encodeURIComponent(article.slug)}`}
      className="group related-card"
    >
      <span className="related-thumb" aria-hidden="true">
        {hasImage ? (
          <img loading="lazy" src={article.coverImage} alt="" />
        ) : (
          <ArticleCover article={article} showTitle={false} />
        )}
      </span>
      <span className="related-copy">
        <small>{article.category}</small>
        <strong>{article.title}</strong>
      </span>
    </a>
  );
}

/**
 * Layout de leitura com trilhos (Medium escuro): mini-header fixo,
 * byline em linha única, tags inline, capa 16/9, pull quote breakout,
 * barra de ação fixa (mobile), trilho "Neste texto" + ticks de
 * progresso e trilho de ações + relacionadas em lista (desktop).
 */
export default function ArticleDetailView({ slug }: { slug: string }) {
  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeHeading, setActiveHeading] = useState('');
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    (async () => {
      try {
        const data = await getArticle(slug);
        if (!active) return;
        setArticle(data);
        try {
          const rel = await getArticles({ category: data.category });
          if (active) setRelated(selectRelated(rel, slug));
        } catch {
          /* relacionadas são opcionais */
        }
      } catch (e) {
        if (active) setError(errorMessage(e, 'Não conseguimos carregar esta matéria.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  // SEO por artigo: título, meta description/OG e JSON-LD NewsArticle
  useEffect(() => {
    if (!article) return;
    document.title = `${article.title} — New Sports`;
    const description = article.subtitle || article.title;
    setMeta('description', description, 'name');
    setMeta('og:title', article.title);
    setMeta('og:description', description);
    setMeta('og:type', 'article');
    if (article.coverImage) setMeta('og:image', article.coverImage);
    setMeta('twitter:title', article.title);
    setMeta('twitter:description', description);
    if (article.coverImage) setMeta('twitter:image', article.coverImage);

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: article.title,
      description,
      image: article.coverImage ? [article.coverImage] : undefined,
      datePublished: article.publishedAt,
      author: { '@type': 'Person', name: article.author?.name || 'Redação New Sports' },
      publisher: {
        '@type': 'Organization',
        name: 'New Sports',
        logo: { '@type': 'ImageObject', url: '/logo-ns-white.png' },
      },
    };
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'ns-article-jsonld';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
    return () => {
      document.title = SITE_TITLE;
      document.getElementById('ns-article-jsonld')?.remove();
    };
  }, [article]);

  const bodyHtml = useMemo(() => (article ? renderBody(article.content) : ''), [article]);
  const headings = useMemo(() => extractHeadings(bodyHtml), [bodyHtml]);

  // Progresso de leitura (anel do mini-header + ticks do trilho).
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = document.documentElement;
      const total = el.scrollHeight - el.clientHeight;
      setProgress(total > 0 ? Math.min(100, Math.max(0, (el.scrollTop / total) * 100)) : 0);
      if (bodyRef.current) {
        const hs = Array.from(bodyRef.current.querySelectorAll('h2[id]')) as HTMLElement[];
        let current = '';
        for (const h of hs) {
          if (h.getBoundingClientRect().top <= 160) current = h.id;
        }
        setActiveHeading(current);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [bodyHtml]);

  const handleShare = async () => {
    if (!article) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: article.title, text: article.subtitle, url: window.location.href });
      } catch {
        /* usuário cancelou */
      }
    } else {
      void handleCopy();
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard indisponível */
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[850px]">
        <div className="mb-4 h-7 w-[180px] animate-pulse rounded bg-bg-deep" aria-hidden="true" />
        <div className="mb-4 h-16 animate-pulse rounded bg-bg-deep" aria-hidden="true" />
        <div className="h-[380px] animate-pulse rounded bg-bg-deep" aria-hidden="true" />
        <p className="mt-4 text-center text-[12px] text-text-muted">Carregando a matéria…</p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="mx-auto my-10 max-w-[560px]">
        <EmptyState
          title="Não conseguimos carregar esta matéria"
          action={
            <a
              className="inline-flex items-center gap-2 bg-accent px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-white transition-colors hover:bg-accent-light"
              href="/noticias"
            >
              Voltar para Notícias
            </a>
          }
        >
          {error || 'Matéria não encontrada.'}
        </EmptyState>
      </div>
    );
  }

  const authorInitials = (article.author?.name || 'NS')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const R = 9;
  const CIRC = 2 * Math.PI * R;

  return (
    <article className="article-layout">
      <style>{ARTICLE_BODY_CSS}</style>

      {/* Mini-header fixo: chevron + "Notícias" + título truncado + compartilhar + anel de progresso. */}
      <div className="mini-header">
        <a className="mini-header-back" href="/noticias" aria-label="Voltar para Notícias">
          <ChevronLeft size={18} /> Notícias
        </a>
        <span className="mini-header-title">{article.title}</span>
        <span className="mini-header-ring" aria-label={`Leitura: ${Math.round(progress)}%`}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <circle cx="11" cy="11" r={R} fill="none" style={{ stroke: 'var(--color-border)' }} strokeWidth="2.5" />
            <circle
              cx="11"
              cy="11"
              r={R}
              fill="none"
              style={{ stroke: 'var(--color-accent-light)' }}
              strokeWidth="2.5"
              strokeDasharray={`${CIRC} ${CIRC}`}
              strokeDashoffset={CIRC * (1 - progress / 100)}
              strokeLinecap="round"
              transform="rotate(-90 11 11)"
            />
          </svg>
        </span>
        <button type="button" className="icon-button mini-header-share" onClick={handleShare} aria-label="Compartilhar matéria">
          <Share2 size={15} />
        </button>
      </div>

      {/* Trilho esquerdo (desktop): "Neste texto" + ticks de progresso. */}
      <aside className="article-rail-left" aria-label="Neste texto">
        <span className="article-rail-label">Neste texto</span>
        {headings.length === 0 ? (
          <p className="article-rail-empty">Sem seções neste texto.</p>
        ) : (
          <ul className="article-toc">
            {headings.map((h) => (
              <li key={h.id} className={activeHeading === h.id ? 'active' : ''}>
                <a href={`#${h.id}`} onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}>
                  <i aria-hidden="true" />
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        )}
        <span className="article-rail-cat">{article.category}</span>
      </aside>

      {/* Coluna de leitura. */}
      <div className="article-column">
        <header className="article-head">
          <span className="article-kicker">{article.category}</span>
          <h1>{article.title}</h1>
          {article.subtitle && <p className="article-subtitle">{article.subtitle}</p>}
          {/* Byline em linha única + tags inline. */}
          <div className="byline-line">
            {article.author?.avatar ? (
              <img
                src={article.author.avatar}
                alt={article.author.name}
                className="byline-avatar"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <span className="byline-avatar-fallback">{authorInitials}</span>
            )}
            <span className="byline-text">
              Por <b>{article.author?.name || 'Redação New Sports'}</b>
              {article.author?.role ? ` · ${article.author.role}` : ''}
              {' · '}
              {formatDateTime(article.publishedAt)}
              {article.readingTime ? ` · ${article.readingTime} min de leitura` : ''}
            </span>
          </div>
          {article.tags?.length > 0 && (
            <div className="tag-row article-tags">
              <Tag size={14} className="self-center text-text-muted" />
              {article.tags.map((t) => (
                <a
                  key={t}
                  className="tag-chip"
                  href={`/noticias?search=${encodeURIComponent(t)}`}
                >
                  #{t}
                </a>
              ))}
            </div>
          )}
        </header>

        {/* Capa 16/9 fixa. */}
        {article.coverImage ? (
          <img className="article-cover-img" src={article.coverImage} alt={article.title} />
        ) : (
          <div className="article-cover-typo">
            <ArticleCover article={article} />
          </div>
        )}

        <div className="ns-article-body" ref={bodyRef} dangerouslySetInnerHTML={{ __html: bodyHtml }} />
      </div>

      {/* Trilho direito (desktop): ações + relacionadas em lista. */}
      <aside className="article-rail-right" aria-label="Ações e relacionadas">
        <div className="article-rail-actions">
          <button type="button" onClick={handleShare} aria-label="Compartilhar">
            <Share2 size={16} />
            <span>Compartilhar</span>
          </button>
          <button type="button" onClick={handleCopy} aria-label="Copiar link">
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? 'Copiado!' : 'Copiar link'}</span>
          </button>
          {article.readingTime ? <span className="article-rail-reading">{article.readingTime} min de leitura</span> : null}
        </div>
        {related.length > 0 && (
          <div className="article-rail-related">
            <span className="article-rail-label">Relacionadas</span>
            <ul>
              {related.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <a href={`/noticias/${encodeURIComponent(a.slug)}`}>
                    <small>{a.category}</small>
                    <strong>{a.title}</strong>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      {/* "Continue lendo" como tira horizontal rolável (mobile). */}
      {related.length > 0 && (
        <section className="related-strip-section" aria-label="Continue lendo">
          <div className="related-strip-head">
            <h2>Continue lendo</h2>
            <a className="text-link" href="/noticias">
              Ver todas <ArrowRight size={13} />
            </a>
          </div>
          <div className="related-strip">
            {related.map((a) => (
              <RelatedCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}

      {/* Barra de ação fixa (mobile): Compartilhar + Copiar + Topo. */}
      <StickyActionBar>
        <button className="sticky-action-primary" onClick={handleShare} type="button">
          <Share2 size={15} /> Compartilhar
        </button>
        <button className="sticky-action-ghost" onClick={handleCopy} type="button">
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? 'Copiado!' : 'Copiar link'}
        </button>
        <button
          className="sticky-action-ghost"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          type="button"
        >
          <ArrowUp size={15} /> Topo
        </button>
      </StickyActionBar>
    </article>
  );
}
