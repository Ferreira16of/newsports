import type { FeedGroup, FeedItem } from '../lib/home';
import { formatDateTime, timeAgo } from '../lib/format';
import ArticleCover from './ArticleCover';

/**
 * Timeline cronológica com agrupadores de data + trilho de tempo
 * (Flask + Shortcut): mistura matérias e notas numa só linha do tempo.
 * A matéria mais recente do primeiro grupo ganha tratamento de lead
 * dentro do fluxo (imagem grande acima do título) — não um hero.
 * Usado em `/` e `/noticias`; base de `/notas` (variant="notes").
 */

function ArticleLine({ item, lead }: { item: FeedItem; lead?: boolean }) {
  const a = item.article!;
  const hasImage = Boolean(a.coverImage);
  return (
    <a
      href={`/noticias/${encodeURIComponent(a.slug)}`}
      className={`feed-item feed-article ${lead ? 'feed-lead' : ''}`}
    >
      <span className="feed-time" aria-hidden="true">
        {timeAgo(a.publishedAt)}
      </span>
      <span className="feed-body">
        {lead && (
          <span className="feed-lead-media" aria-hidden="true">
            {hasImage ? (
              <img loading="lazy" src={a.coverImage} alt="" />
            ) : (
              <ArticleCover article={a} showTitle={false} />
            )}
          </span>
        )}
        <small className="feed-cat">{a.category}</small>
        <strong className="feed-title">{a.title}</strong>
        <span className="feed-meta">
          {a.readingTime ? `${a.readingTime} min de leitura · ` : ''}
          {formatDateTime(a.publishedAt)}
        </span>
        {!lead && (
          <span className="feed-thumb" aria-hidden="true">
            {hasImage ? (
              <img loading="lazy" src={a.coverImage} alt="" />
            ) : (
              <ArticleCover article={a} showTitle={false} />
            )}
          </span>
        )}
      </span>
    </a>
  );
}

function NoteLine({ item, wideMedia }: { item: FeedItem; wideMedia?: boolean }) {
  const n = item.note!;
  const urgent = n.category === 'URGENTE';
  return (
    <article className={`feed-item feed-note-card ${urgent ? 'urgent' : ''}`}>
      <span className="feed-time" aria-hidden="true">
        {timeAgo(n.publishedAt)}
      </span>
      <span className="feed-body">
        <small className="feed-cat">
          {urgent && <span className="feed-urgent-badge">Urgente</span>}
          {n.category}
        </small>
        <strong className="feed-title">{n.text}</strong>
        <span className="feed-meta">
          Por {n.authorName} · {timeAgo(n.publishedAt)}
        </span>
        {n.imageUrl && (
          <span className={`feed-note-media ${wideMedia ? 'wide' : ''}`} aria-hidden="true">
            <img loading="lazy" src={n.imageUrl} alt="" />
          </span>
        )}
      </span>
    </article>
  );
}

export default function FeedTimeline({
  groups,
  leadFirst = true,
  variant = 'default',
}: {
  groups: FeedGroup[];
  leadFirst?: boolean;
  variant?: 'default' | 'notes';
}) {
  const wideMedia = variant === 'notes';
  return (
    <div className="feed-timeline">
      {groups.map((group) => (
        <section className="feed-group" key={group.label} aria-label={group.label}>
          <h3 className="feed-group-label">{group.label}</h3>
          <div className="feed-group-items">
            {group.items.map((item, i) =>
              item.kind === 'article' ? (
                <ArticleLine
                  key={item.id}
                  item={item}
                  lead={leadFirst && groups[0] === group && i === 0 && item.kind === 'article'}
                />
              ) : (
                <NoteLine key={item.id} item={item} wideMedia={wideMedia} />
              ),
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
