import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import DOMPurify from 'dompurify';
import { Check, ChevronLeft, Share2, Tag } from 'lucide-react';
import type { Article } from '../types';
import { getArticle, getArticles, errorMessage } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { ArticleCard, Empty, categoryAccent } from '../components/ui';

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

/** Conteúdo pode ser HTML (editor rico) ou texto puro do backup antigo. */
function renderBody(content: string): string {
  if (!content) return '';
  if (/<(p|h2|h3|blockquote|ul|ol|li|strong|em|a|br)[\s>]/.test(content)) {
    return DOMPurify.sanitize(content, {
      ALLOWED_TAGS: ['p', 'h2', 'h3', 'h4', 'blockquote', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'a', 'br', 'img', 'figure', 'figcaption'],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'target', 'rel'],
    });
  }
  const paragraphs = content.split(/\n\s*\n/).filter(Boolean);
  const html = paragraphs
    .map((p) => {
      const trimmed = p.trim();
      if (trimmed.startsWith('### ')) return `<h3>${DOMPurify.sanitize(trimmed.slice(4))}</h3>`;
      if (trimmed.startsWith('> ')) return `<blockquote>${DOMPurify.sanitize(trimmed.slice(2))}</blockquote>`;
      if (trimmed.startsWith('- ')) {
        const items = trimmed
          .split('\n')
          .map((li) => `<li>${DOMPurify.sanitize(li.replace(/^- /, ''))}</li>`)
          .join('');
        return `<ul>${items}</ul>`;
      }
      return `<p>${DOMPurify.sanitize(trimmed.replace(/\n/g, '<br />'))}</p>`;
    })
    .join('');
  return html;
}

export default function ArticleDetailView({ slug }: { slug: string }) {
  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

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
          if (active) setRelated(rel.filter((a) => a.slug !== slug).slice(0, 3));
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

  const handleShare = async () => {
    if (!article) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: article.title, text: article.subtitle, url: window.location.href });
      } catch {
        /* usuário cancelou */
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
      } catch {
        /* clipboard indisponível */
      }
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: 850, margin: '0 auto' }}>
        <div className="skeleton" style={{ height: 28, width: 180, marginBottom: 18 }} />
        <div className="skeleton" style={{ height: 64, marginBottom: 18 }} />
        <div className="skeleton" style={{ height: 380 }} />
      </div>
    );
  }

  if (!article) {
    return (
      <div style={{ maxWidth: 560, margin: '40px auto' }}>
        <Empty
          title="Não conseguimos carregar esta matéria"
          action={
            <a className="btn btn-primary" href="/noticias">
              Voltar para Notícias
            </a>
          }
        >
          {error || 'Matéria não encontrada.'}
        </Empty>
      </div>
    );
  }

  const authorInitials = (article.author?.name || 'NS')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <article className="article-detail">
      <a className="text-link" href="/noticias">
        <ChevronLeft size={15} /> Voltar às notícias
      </a>

      <header className="article-detail-head">
        <span className="eyebrow">{article.category}</span>
        <h1>{article.title}</h1>
        <p>{article.subtitle}</p>
        <div className="author-row">
          {article.author?.avatar ? (
            <img src={article.author.avatar} alt={article.author.name} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          ) : (
            <span className="avatar-fallback">{authorInitials}</span>
          )}
          <div>
            <div style={{ fontSize: 13, fontWeight: 700 }}>
              Por {article.author?.name || 'Redação New Sports'}
              {article.author?.role ? ` · ${article.author.role}` : ''}
            </div>
            <small style={{ color: 'var(--color-secondary)', fontSize: 11 }}>{formatDateTime(article.publishedAt)}</small>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
            {article.readingTime ? <span style={{ fontSize: 11, color: 'var(--color-secondary)' }}>{article.readingTime} min de leitura</span> : null}
            <button className="btn btn-ghost" onClick={handleShare} type="button">
              {copied ? <Check size={14} /> : <Share2 size={14} />}
              {copied ? 'Link copiado!' : 'Compartilhar'}
            </button>
          </div>
        </div>
      </header>

      {article.coverImage ? (
        <img className="detail-cover" src={article.coverImage} alt={article.title} />
      ) : (
        /* Sem imagem do admin, o cabeçalho tipográfico é a capa: categoria + monograma NS. */
        <div
          className="typo-cover detail-typo"
          style={{ '--cat-accent': categoryAccent(article.category) } as CSSProperties}
          aria-hidden="true"
        >
          <span className="typo-mono">NS</span>
          <span className="typo-cat">{article.category}</span>
          <span className="typo-rule" />
        </div>
      )}

      {article.tags?.length > 0 && (
        <div className="tag-row" style={{ maxWidth: 680, margin: '24px auto 0' }}>
          <Tag size={14} style={{ color: 'var(--color-secondary)' }} />
          {article.tags.map((t) => (
            <a className="tag-chip" key={t} href={`/noticias?search=${encodeURIComponent(t)}`}>
              #{t}
            </a>
          ))}
        </div>
      )}

      <div className="article-body" dangerouslySetInnerHTML={{ __html: bodyHtml }} />

      {related.length > 0 && (
        <section className="content-section" style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div className="section-heading">
            <div>
              <span className="eyebrow">Continue lendo</span>
              <h2>Matérias relacionadas</h2>
            </div>
            <a className="text-link" href="/noticias">
              Ver todas
            </a>
          </div>
          <div className="article-grid">
            {related.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
