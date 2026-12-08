import { ArrowRight, Inbox, Trophy } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { Article, Match } from '../types';
import { formatDateShort, formatDateTime, isLive, score, statusLabel } from '../lib/format';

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

/** Cor de acento de cada categoria — usada só na capa tipográfica e na faixa dela.
 * Paleta azul (rodada 2): sem verde em nenhuma categoria. */
export function categoryAccent(category: string): string {
  switch (category) {
    case 'Futebol Brasileiro':
      return '#7A73FF';
    case 'Internacional':
      return '#7CC4FF';
    case 'Mercado da Bola':
      return '#FFB224';
    case 'Champions League':
      return '#9DB4FF';
    case 'Libertadores':
      return '#FF8A5C';
    case 'Seleção':
      return '#FFE45C';
    case 'Geral':
      return '#93A5BD';
    default:
      return '#7A73FF';
  }
}

/**
 * Cor lateral de cada competição (barra do grupo no Ao Vivo e no
 * calendário, padrão PostHog): tons de azul determinísticos a partir do
 * nome — a mesma competição sempre tem a mesma cor.
 */
const COMPETITION_COLORS = ['#635BFF', '#7A73FF', '#9ECBFF', '#5E6AD2', '#7CC4FF', '#9DB4FF', '#3D6EA5'];

export function competitionColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return COMPETITION_COLORS[hash % COMPETITION_COLORS.length];
}

/**
 * Capa tipográfica: quando a matéria não tem imagem do admin, a capa é
 * tipografia sobre navy com a cor da categoria — nunca foto inventada.
 * `showTitle=false` quando o título já aparece em outro lugar do cartão.
 */
export function TypoCover({ article, showTitle = true }: { article: Article; showTitle?: boolean }) {
  const style = { '--cat-accent': categoryAccent(article.category) } as CSSProperties;
  return (
    <div className="typo-cover" style={style} aria-hidden="true">
      <span className="typo-mono">NS</span>
      <span className="typo-cat">{article.category}</span>
      {showTitle && <h3>{article.title}</h3>}
      <span className="typo-rule" />
    </div>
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
          <b>{match.homeTeam?.name}</b>
        </span>
        <strong>{score(match)}</strong>
        <span className="match-team away">
          <b>{match.awayTeam?.name}</b>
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

/** Linha densa do feed ao vivo: minuto em destaque, nomes completos, placar grande. */
export function LiveMatchRow({ match }: { match: Match }) {
  const live = isLive(match);
  return (
    <a className="live-row" href={`/jogo/${encodeURIComponent(String(match.id))}`}>
      <span className={`live-minute ${live ? '' : 'not-live'}`}>
        {live && <i aria-hidden="true" />}
        {statusLabel(match)}
      </span>
      <span className="live-team">
        <TeamLogo name={match.homeTeam?.name ?? ''} logo={match.homeTeam?.logo} size={24} />
        <b>{match.homeTeam?.name}</b>
      </span>
      <strong className="live-score">{score(match)}</strong>
      <span className="live-team away">
        <b>{match.awayTeam?.name}</b>
        <TeamLogo name={match.awayTeam?.name ?? ''} logo={match.awayTeam?.logo} size={24} />
      </span>
      <span className="live-meta">
        {match.round ? <b>{match.round}</b> : null}
        {formatDateShort(match.startTimestamp)}
      </span>
    </a>
  );
}

export function ArticleCard({ article, wide = false }: { article: Article; wide?: boolean }) {
  const hasImage = Boolean(article.coverImage);
  return (
    <a className={`article-card ${wide ? 'wide' : ''}`} href={`/noticias/${encodeURIComponent(article.slug)}`}>
      <div className="article-image">
        {hasImage ? (
          <img loading="lazy" src={article.coverImage} alt="" />
        ) : (
          <TypoCover article={article} />
        )}
        {hasImage && <span className="category-tag">{article.category}</span>}
      </div>
      <div className="article-copy">
        <small>
          {article.category} · {formatDateTime(article.publishedAt)}
        </small>
        <h3>{article.title}</h3>
        <p>{article.subtitle}</p>
        <span className="read-more">
          Ler matéria <ArrowRight size={13} />
        </span>
      </div>
    </a>
  );
}

/**
 * Linha de feed estilo Medium (lista de notícias): meta, título 24px em
 * negrito, subtítulo cinza, metadados e miniatura à direita, hairline entre
 * as linhas. Usada na lista de notícias; a home usa cartões variados.
 */
export function ArticleRow({ article }: { article: Article }) {
  const hasImage = Boolean(article.coverImage);
  return (
    <a className="article-row" href={`/noticias/${encodeURIComponent(article.slug)}`}>
      <div>
        <small>
          {article.category} · {formatDateTime(article.publishedAt)}
        </small>
        <h3>{article.title}</h3>
        <p>{article.subtitle}</p>
        <span className="article-row-meta">
          {article.readingTime ? <span>{article.readingTime} min de leitura</span> : null}
          <span>
            Ler matéria <ArrowRight size={12} style={{ verticalAlign: -1 }} />
          </span>
        </span>
      </div>
      <span className="article-row-thumb" aria-hidden="true">
        {hasImage ? <img loading="lazy" src={article.coverImage} alt="" /> : <TypoCover article={article} showTitle={false} />}
      </span>
    </a>
  );
}

/**
 * Estado vazio / indisponível (padrão Linear): explicação curta + ação útil.
 * `children` é sempre string — nunca renderiza objeto cru.
 */
export function Empty({ children, title, action }: { children: string; title?: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true">
        <Inbox size={20} />
      </span>
      <span className="empty-mono">New Sports</span>
      {title ? <h3>{title}</h3> : null}
      <p>{children}</p>
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}

export function SkeletonCard() {
  return <div className="skeleton" style={{ height: 190 }} aria-hidden="true" />;
}

export function SkeletonRow() {
  return <div className="skeleton" style={{ height: 62 }} aria-hidden="true" />;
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
