import { formatDateTime } from '../lib/format';

/**
 * Trilho direito do editor admin (Hygraph): status, prévia do slug,
 * contagem de caracteres do conteúdo, data de publicação (quando
 * existir) e "Destaque" como switch.
 */
export default function EditorInfoRail({
  status,
  slug,
  charCount,
  publishedAt,
  featured,
  onToggleFeatured,
  showFeatured = true,
}: {
  status: 'Rascunho' | 'Publicado';
  slug: string;
  charCount: number;
  publishedAt?: string;
  featured: boolean;
  onToggleFeatured: () => void;
  showFeatured?: boolean;
}) {
  return (
    <aside className="editor-info-rail" aria-label="Informações da matéria">
      <h2>Info</h2>
      <dl>
        <div>
          <dt>Status</dt>
          <dd>
            <span className={`editor-status ${status === 'Publicado' ? 'published' : ''}`}>{status}</span>
          </dd>
        </div>
        <div>
          <dt>Slug</dt>
          <dd className="editor-slug">/noticias/{slug || 'sem-titulo'}</dd>
        </div>
        <div>
          <dt>Conteúdo</dt>
          <dd>{charCount} caracteres</dd>
        </div>
        <div>
          <dt>Publicação</dt>
          <dd>{publishedAt ? formatDateTime(publishedAt) : 'Ainda não publicada'}</dd>
        </div>
      </dl>
      {showFeatured && (
        <div className="editor-info-switch">
          <span>
            <b>Destaque</b>
            <small>Aparece como lead do feed</small>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={featured}
            aria-label="Destacar matéria"
            className={`switch ${featured ? 'on' : ''}`}
            onClick={onToggleFeatured}
          >
            <span aria-hidden="true" />
          </button>
        </div>
      )}
    </aside>
  );
}
