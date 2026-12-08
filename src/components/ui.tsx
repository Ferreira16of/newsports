import { useState } from 'react';
import { Inbox } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { Article } from '../types';
import { playerInitials, playerPhotoUrl } from '../lib/match';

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

/**
 * Avatar do jogador no campo de escalações (§5.5.2): foto ESPN quando
 * o id é um id real de atleta E a foto existe; círculo com iniciais
 * em qualquer outro caso — nunca imagem quebrada. A fonte é parcial
 * por jogador (3/6 testados deram 200, 3 deram 404), então o `onError`
 * é obrigatório, não opcional. Ids sintéticos (`espn-home-0`, do
 * fixture sem `athlete`) nem viram URL: vão direto para as iniciais.
 * Com `urls`, tenta cada URL em ordem (cadeia ESPN → Sofascore,
 * §11.6) antes de cair para as iniciais.
 */
export function PlayerAvatar({
  athleteId,
  name,
  size = 40,
  urls,
}: {
  athleteId?: string | number;
  name: string;
  size?: number;
  urls?: string[];
}) {
  const [failedIdx, setFailedIdx] = useState(0);
  const chain = urls ?? (playerPhotoUrl(athleteId) ? [playerPhotoUrl(athleteId) as string] : []);
  const url = chain[failedIdx] ?? null;
  if (url) {
    return (
      <img
        src={url}
        alt={name}
        width={size}
        height={size}
        loading="lazy"
        style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }}
        onError={() => setFailedIdx((i) => i + 1)}
      />
    );
  }
  return (
    <span
      className="lineup-pitch-initials"
      style={{ width: size, height: size, fontSize: Math.max(10, size / 3) }}
      aria-label={name}
    >
      {playerInitials(name)}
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

