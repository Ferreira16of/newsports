import DOMPurify from 'dompurify';
import { slugify } from './format';

/**
 * Corpo da matéria (HTML vindo do admin) — extraído de
 * ArticleDetailView para ser reutilizado pela pré-visualização do
 * editor (/admin) no mesmo layout real de leitura.
 *
 * Serifa, capitular no primeiro parágrafo e pull quote como breakout
 * de largura total (sai da coluna de texto, com barra lateral de
 * acento — Medium). Escopo local `.ns-article-body`. Cores via tokens
 * de tema (var(--color-*)), para o corpo acompanhar claro/escuro.
 */
export const ARTICLE_BODY_CSS = `
.ns-article-body { max-width: 680px; margin: 35px auto; font-family: "Source Serif 4", Georgia, "Times New Roman", serif; font-size: 20px; line-height: 1.65; color: var(--color-text); }
.ns-article-body p { margin: 0 0 22px; }
.ns-article-body > p:first-of-type::first-letter { font-family: "Source Serif 4", Georgia, serif; font-size: 3.4em; float: left; line-height: 0.85; padding-right: 10px; padding-top: 6px; color: var(--color-accent-light); font-weight: 700; }
.ns-article-body h2 { font-family: Inter, ui-sans-serif, system-ui, sans-serif; font-weight: 800; font-size: 26px; line-height: 1.15; text-transform: uppercase; margin: 32px 0 14px; color: var(--color-text); scroll-margin-top: 130px; }
.ns-article-body h3 { font-family: Inter, ui-sans-serif, system-ui, sans-serif; font-weight: 800; font-size: 21px; margin: 28px 0 12px; color: var(--color-text); scroll-margin-top: 130px; }
.ns-article-body blockquote { border-left: 4px solid var(--color-accent); margin: 28px 0; padding: 16px 22px; background: var(--color-bg-deep); font-style: italic; font-size: 23px; line-height: 1.5; color: var(--color-text); }
.ns-article-body ul, .ns-article-body ol { margin: 0 0 20px; padding-left: 22px; }
.ns-article-body li { margin-bottom: 8px; }
.ns-article-body a { color: var(--color-accent-light); text-decoration: underline; }
.ns-article-body a:hover { color: var(--color-accent-label); }
.ns-article-body img { max-width: 100%; height: auto; border-radius: 8px; }
.ns-article-body figure { margin: 0 0 22px; }
.ns-article-body figcaption { font-family: Inter, ui-sans-serif, system-ui, sans-serif; font-size: 12px; color: var(--color-text-muted); margin-top: 8px; }
@media (min-width: 1024px) {
  .ns-article-body blockquote { width: calc(100% + 160px); margin-left: -80px; }
}
@media (max-width: 720px) {
  .ns-article-body { font-size: 18px; }
  .ns-article-body blockquote { font-size: 20px; }
}
`;

/** Conteúdo pode ser HTML (editor rico) ou texto puro do backup antigo. */
export function renderBody(content: string): string {
  if (!content) return '';
  let html: string;
  if (/<(p|h2|h3|blockquote|ul|ol|li|strong|em|a|br)[\s>]/.test(content)) {
    html = DOMPurify.sanitize(content, {
      ALLOWED_TAGS: ['p', 'h2', 'h3', 'h4', 'blockquote', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'a', 'br', 'img', 'figure', 'figcaption'],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'target', 'rel'],
    });
  } else {
    const paragraphs = content.split(/\n\s*\n/).filter(Boolean);
    html = paragraphs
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
  }
  return addHeadingIds(html);
}

/** Injeta `id` nos h2 do corpo para o sumário "Neste texto". */
function addHeadingIds(html: string): string {
  const seen = new Set<string>();
  return html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_m, inner: string) => {
    const text = inner.replace(/<[^>]*>/g, '').trim();
    let id = slugify(text) || 'secao';
    let n = 2;
    while (seen.has(id)) id = `${slugify(text) || 'secao'}-${n++}`;
    seen.add(id);
    return `<h2 id="${id}">${inner}</h2>`;
  });
}

/** Sumário "Neste texto": os h2 do corpo já renderizado. */
export function extractHeadings(html: string): Array<{ id: string; text: string }> {
  const out: Array<{ id: string; text: string }> = [];
  const re = /<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    out.push({ id: m[1], text: m[2].replace(/<[^>]*>/g, '').trim() });
  }
  return out;
}
