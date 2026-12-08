import { Inbox } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { Article } from '../types';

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

