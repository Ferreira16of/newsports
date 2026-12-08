import type { Article } from '../types';

/**
 * Acento azul de cada categoria — mesma ideia do `categoryAccent` de
 * `ui.tsx`, mas sem o neon anterior: "Futebol Brasileiro" e o
 * padrão passam a usar o azul-claro #7A73FF.
 */
export function articleAccent(category: string): string {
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
 * Capa tipográfica: quando a matéria não tem imagem do admin, a capa é
 * tipografia sobre navy com a cor da categoria — nunca foto inventada.
 * Versão local das views do trabalhador B (escuro azul, sem o acento antigo).
 */
export default function ArticleCover({
  article,
  showTitle = true,
  className = '',
}: {
  article: Article;
  showTitle?: boolean;
  className?: string;
}) {
  const accent = articleAccent(article.category);
  return (
    <div
      className={`relative flex h-full min-h-[175px] flex-col justify-end gap-2 overflow-hidden bg-[#0A1E33] p-4 text-white ${className}`}
      style={{
        backgroundImage: 'linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0) 55%)',
      }}
      aria-hidden="true"
    >
      <span className="absolute bottom-0 left-0 top-0 w-[5px]" style={{ background: accent }} />
      <span className="pointer-events-none absolute -top-3 right-1 select-none font-sans text-[96px] font-black leading-none tracking-tighter text-white/5">
        NS
      </span>
      <span
        className="relative text-[10px] font-extrabold uppercase tracking-[0.16em]"
        style={{ color: accent }}
      >
        {article.category}
      </span>
      {showTitle && (
        <h3 className="relative m-0 font-sans text-[19px] font-extrabold uppercase leading-tight text-white [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:4] overflow-hidden">
          {article.title}
        </h3>
      )}
      <span className="relative h-[3px] w-[34px]" style={{ background: accent }} />
    </div>
  );
}
