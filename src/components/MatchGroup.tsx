import { useState, type ReactNode } from 'react';
import { Trophy } from 'lucide-react';
import type { Match } from '../types';
import { competitionColor } from './ui';

/**
 * Grupo por competição v2 (§2.3, Sofascore + Superthread): cabeçalho de
 * liga com escudo (troféu genérico até haver escudo de competição na
 * fonte), nome em negrito, país abaixo em cinza (só quando a fonte
 * trouxer), contador "mostrados/total" e seta recolher/expandir.
 * O grupo mostra os primeiros `pageSize` jogos e "Ver mais" expande
 * sem navegar. Ligas com jogos ao vivo abrem expandidas; as demais,
 * recolhidas por padrão.
 */
export default function MatchGroup({
  name,
  country,
  matches,
  total,
  pageSize = 5,
  defaultOpen,
  children,
}: {
  name: string;
  country?: string;
  matches: Match[];
  /** Total da competição no dia (do calendário); sem ele, total = matches.length. */
  total?: number;
  pageSize?: number;
  defaultOpen?: boolean;
  children: (visible: Match[]) => ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  const [expanded, setExpanded] = useState(false);
  const totalCount = total ?? matches.length;
  const visible = expanded ? matches : matches.slice(0, pageSize);

  return (
    <section className="match-group" aria-label={name} style={{ '--group-color': competitionColor(name) } as React.CSSProperties}>
      <button
        type="button"
        className="match-group-head"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <Trophy size={15} />
        <span className="match-group-name">{name}</span>
        <small>
          {country ? <span className="match-group-country">{country}</span> : null}
          {visible.length}/{totalCount}
        </small>
        <span className={`match-group-chevron ${open ? 'open' : ''}`} aria-hidden="true">
          ‹
        </span>
      </button>
      {open && (
        <>
          {children(visible)}
          {matches.length > pageSize && !expanded && (
            <button type="button" className="match-group-more" onClick={() => setExpanded(true)}>
              Ver mais ({matches.length - pageSize} {matches.length - pageSize === 1 ? 'jogo' : 'jogos'})
            </button>
          )}
          {expanded && matches.length > pageSize && (
            <button type="button" className="match-group-more" onClick={() => setExpanded(false)}>
              Ver menos
            </button>
          )}
        </>
      )}
    </section>
  );
}
