import { ArrowRight, Trophy } from 'lucide-react';
import type { Article, Match } from '../types';
import { formatDateTime, isLive, score, statusLabel } from '../lib/format';

export function TeamLogo({ name, logo, size = 26 }: { name: string; logo?: string; size?: number }) {
  if (logo) {
    return (
      <img
        src={logo}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        style={{ width: size, height: size }}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    );
  }
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <span className="crest-fallback" style={{ width: size, height: size, fontSize: Math.max(9, size / 3) }}>
      {initials}
    </span>
  );
}

export function MatchCard({ match }: { match: Match }) {
  const live = isLive(match);
  return (
    <a className="match-row" href={`/jogo/${encodeURIComponent(String(match.id))}`}>
      <span className="match-league">
        <Trophy size={13} />
        <span className="league-name">{match.tournament?.name || 'Futebol'}</span>
        <b className={`match-status ${live ? 'live-status' : ''}`}>{statusLabel(match)}</b>
      </span>
      <span className="match-score">
        <span className="match-team">
          <TeamLogo name={match.homeTeam?.name ?? ''} logo={match.homeTeam?.logo} />
          <b>{match.homeTeam?.shortName || match.homeTeam?.name}</b>
        </span>
        <strong>{score(match)}</strong>
        <span className="match-team away">
          <b>{match.awayTeam?.shortName || match.awayTeam?.name}</b>
          <TeamLogo name={match.awayTeam?.name ?? ''} logo={match.awayTeam?.logo} />
        </span>
      </span>
      <span className="match-foot">
        <span>{formatDateTime(match.startTimestamp)}</span>
        <span>
          Detalhes <ArrowRight size={12} />
        </span>
      </span>
    </a>
  );
}

export function ArticleCard({ article, featured = false }: { article: Article; featured?: boolean }) {
  return (
    <a className={`article-card ${featured ? 'featured-card' : ''}`} href={`/noticias/${encodeURIComponent(article.slug)}`}>
      <div className="article-image">
        {article.coverImage && <img loading="lazy" src={article.coverImage} alt="" />}
        <span className="category-tag">{article.category}</span>
      </div>
      <div className="article-copy">
        <small>{formatDateTime(article.publishedAt)}</small>
        <h3>{article.title}</h3>
        <p>{article.subtitle}</p>
        <span className="read-more">
          Ler matéria <ArrowRight size={13} />
        </span>
      </div>
    </a>
  );
}

export function Empty({ children }: { children: string }) {
  return (
    <div className="empty-state">
      <b>NS</b>
      <span>{children}</span>
    </div>
  );
}

export function SkeletonCard() {
  return <div className="skeleton" style={{ height: 190 }} aria-hidden="true" />;
}

export function SectionHeading({
  eyebrow,
  title,
  linkHref,
  linkLabel,
}: {
  eyebrow: string;
  title: React.ReactNode;
  linkHref?: string;
  linkLabel?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {linkHref && linkLabel && (
        <a className="text-link" href={linkHref}>
          {linkLabel} <ArrowRight size={14} />
        </a>
      )}
    </div>
  );
}
