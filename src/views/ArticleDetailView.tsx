import { useEffect, useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { ArrowRight, Check, ChevronLeft, Share2, Tag } from 'lucide-react';
import type { Article } from '../types';
import { getArticle, getArticles, errorMessage } from '../lib/api';
import { formatDateTime } from '../lib/format';
import ArticleCover from '../components/ArticleCover';
import EmptyState from '../components/EmptyState';
import ReadingProgress from '../components/ReadingProgress';
import { useDarkPage } from '../components/useDarkPage';

const SITE_TITLE = 'New Sports — Notícias, placares ao vivo e futebol em tempo real';

/**
 * Estilo do corpo da matéria (HTML vindo do admin): serifa sobre escuro,
 * capitular no primeiro parágrafo e pull quote em azul — escopo local
 * `.ns-article-body`, sem tocar no CSS global.
 */
const ARTICLE_BODY_CSS = `
.ns-article-body { max-width: 680px; margin: 35px auto; font-family: "Source Serif 4", Georgia, "Times New Roman", serif; font-size: 20px; line-height: 1.65; color: #F7F8F8; }
.ns-article-body p { margin: 0 0 22px; }
.ns-article-body > p:first-of-type::first-letter { font-family: "Source Serif 4", Georgia, serif; font-size: 3.4em; float: left; line-height: 0.85; padding-right: 10px; padding-top: 6px; color: #7A73FF; font-weight: 700; }
.ns-article-body h2 { font-family: Inter, ui-sans-serif, system-ui, sans-serif; font-weight: 800; font-size: 26px; line-height: 1.15; text-transform: uppercase; margin: 32px 0 14px; color: #F7F8F8; }
.ns-article-body h3 { font-family: Inter, ui-sans-serif, system-ui, sans-serif; font-weight: 800; font-size: 21px; margin: 28px 0 12px; color: #F7F8F8; }
.ns-article-body blockquote { border-left: 4px solid #635BFF; margin: 28px 0; padding: 16px 22px; background: #0D1738; font-style: italic; font-size: 23px; line-height: 1.5; color: #F7F8F8; }
.ns-article-body ul, .ns-article-body ol { margin: 0 0 20px; padding-left: 22px; }
.ns-article-body li { margin-bottom: 8px; }
.ns-article-body a { color: #7A73FF; text-decoration: underline; }
.ns-article-body a:hover { color: #9ECBFF; }
.ns-article-body img { max-width: 100%; height: auto; border-radius: 8px; }
.ns-article-body figure { margin: 0 0 22px; }
.ns-article-body figcaption { font-family: Inter, ui-sans-serif, system-ui, sans-serif; font-size: 12px; color: #8A8F98; margin-top: 8px; }
@media (max-width: 720px) {
  .ns-article-body { font-size: 18px; }
  .ns-article-body blockquote { font-size: 20px; }
}
`;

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

/** Cartão de matéria relacionada — só matérias reais da API. */
function RelatedCard({ article }: { article: Article }) {
  const hasImage = Boolean(article.coverImage);
  return (
    <a
      href={`/noticias/${encodeURIComponent(article.slug)}`}
      className="group block overflow-hidden rounded-lg border border-white/10 bg-[#0D1738] transition-all hover:-translate-y-0.5 hover:border-[#7A73FF]/60 hover:shadow-[0_10px_24px_rgba(0,0,0,0.35)]"
    >
      <div className="h-[175px] overflow-hidden">
        {hasImage ? (
          <img
            loading="lazy"
            src={article.coverImage}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.035]"
          />
        ) : (
          <ArticleCover article={article} />
        )}
      </div>
      <div className="p-4">
        <small className="block text-[10px] font-bold uppercase tracking-[0.08em] text-[#9ECBFF]">
          {article.category} · {formatDateTime(article.publishedAt)}
        </small>
        <h3 className="mb-2 mt-2 font-sans text-[19px] font-extrabold leading-snug text-[#F7F8F8] transition-colors group-hover:text-[#7A73FF]">
          {article.title}
        </h3>
        <p className="m-0 line-clamp-2 text-[13px] leading-relaxed text-[#D0D6E0]">{article.subtitle}</p>
        <span className="mt-4 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.06em] text-[#7A73FF]">
          Ler matéria <ArrowRight size={13} />
        </span>
      </div>
    </a>
  );
}

export default function ArticleDetailView({ slug }: { slug: string }) {
  useDarkPage();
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
        <div className="mb-4 h-7 w-[180px] animate-pulse rounded bg-[#0D1738]" aria-hidden="true" />
        <div className="mb-4 h-16 animate-pulse rounded bg-[#0D1738]" aria-hidden="true" />
        <div className="h-[380px] animate-pulse rounded bg-[#0D1738]" aria-hidden="true" />
        <p className="mt-4 text-center text-[12px] text-[#8A8F98]">Carregando a matéria…</p>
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
              className="inline-flex items-center gap-2 bg-[#635BFF] px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#7A73FF]"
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

  return (
    <article className="text-[#F7F8F8]">
      <style>{ARTICLE_BODY_CSS}</style>
      <ReadingProgress />

      <a
        className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-[#7A73FF] transition-colors hover:text-[#9ECBFF]"
        href="/noticias"
      >
        <ChevronLeft size={15} /> Voltar às notícias
      </a>

      <header className="mx-auto mb-8 mt-5 max-w-[680px]">
        <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#9ECBFF]">
          {article.category}
        </span>
        <h1 className="mb-3 mt-3 font-sans text-[clamp(34px,5vw,42px)] font-extrabold leading-[1.05] tracking-[-0.01em] text-white">
          {article.title}
        </h1>
        <p className="font-serif text-[22px] leading-[1.4] text-[#D0D6E0]">{article.subtitle}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-y border-white/10 py-4">
          {article.author?.avatar ? (
            <img
              src={article.author.avatar}
              alt={article.author.name}
              className="h-11 w-11 rounded-full border border-white/15 object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[#635BFF] font-sans text-base font-black text-white">
              {authorInitials}
            </span>
          )}
          <div>
            <div className="text-[13px] font-bold text-[#F7F8F8]">
              Por {article.author?.name || 'Redação New Sports'}
              {article.author?.role ? ` · ${article.author.role}` : ''}
            </div>
            <small className="text-[11px] text-[#8A8F98]">{formatDateTime(article.publishedAt)}</small>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {article.readingTime ? (
              <span className="text-[11px] text-[#8A8F98]">{article.readingTime} min de leitura</span>
            ) : null}
            <button
              className="inline-flex items-center gap-2 border border-white/20 bg-transparent px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#F7F8F8] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
              onClick={handleShare}
              type="button"
            >
              {copied ? <Check size={14} /> : <Share2 size={14} />}
              {copied ? 'Link copiado!' : 'Compartilhar'}
            </button>
          </div>
        </div>
      </header>

      {article.coverImage ? (
        <img
          className="block max-h-[560px] w-full rounded-lg object-cover"
          src={article.coverImage}
          alt={article.title}
        />
      ) : (
        /* Sem imagem do admin, o cabeçalho tipográfico é a capa: categoria + monograma NS. */
        <div className="mx-auto max-w-[680px]">
          <ArticleCover article={article} className="min-h-[220px] rounded-lg" />
        </div>
      )}

      {article.tags?.length > 0 && (
        <div className="mx-auto mt-6 flex max-w-[680px] flex-wrap gap-2">
          <Tag size={14} className="self-center text-[#8A8F98]" />
          {article.tags.map((t) => (
            <a
              key={t}
              className="border border-white/15 bg-[#0D1738] px-2.5 py-1.5 text-[10px] font-bold text-[#9ECBFF] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
              href={`/noticias?search=${encodeURIComponent(t)}`}
            >
              #{t}
            </a>
          ))}
        </div>
      )}

      <div className="ns-article-body" dangerouslySetInnerHTML={{ __html: bodyHtml }} />

      {/* Barra de ações (Medium): compartilhar / copiar link — só ações reais */}
      <div className="mx-auto flex max-w-[680px] flex-wrap items-center gap-3 border-y border-white/10 py-4">
        <button
          className="inline-flex items-center gap-2 bg-[#635BFF] px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#7A73FF]"
          onClick={handleShare}
          type="button"
        >
          <Share2 size={14} /> Compartilhar matéria
        </button>
        <button
          className="inline-flex items-center gap-2 border border-white/20 bg-transparent px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#F7F8F8] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
          onClick={handleCopy}
          type="button"
        >
          {copied ? <Check size={14} /> : null}
          {copied ? 'Link copiado!' : 'Copiar link'}
        </button>
        <span className="ml-auto text-[11px] text-[#8A8F98]">
          {article.readingTime ? `${article.readingTime} min de leitura · ` : ''}
          {formatDateTime(article.publishedAt)}
        </span>
      </div>

      {related.length > 0 && (
        <section className="mx-auto max-w-[1200px] pt-10">
          <div className="mb-5 flex items-end justify-between gap-4 border-b-2 border-[#635BFF] pb-3">
            <div>
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#9ECBFF]">
                Continue lendo
              </span>
              <h2 className="mb-0 mt-1 font-sans text-[30px] font-extrabold uppercase leading-none text-[#F7F8F8]">
                Matérias relacionadas
              </h2>
            </div>
            <a
              className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-[#7A73FF] transition-colors hover:text-[#9ECBFF]"
              href="/noticias"
            >
              Ver todas
            </a>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {related.map((a) => (
              <RelatedCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
