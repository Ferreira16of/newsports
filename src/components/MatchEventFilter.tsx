import type { IncidentFilter } from '../lib/match';

/**
 * Faixa de filtros por tipo de lance (Checkly): chips com bolinha
 * colorida por tipo + rótulo + contagem. Filtro local sobre os
 * incidentes já carregados — não recarrega nada.
 *
 * Cores semânticas, não de marca: gol = acento, cartões = âmbar,
 * substituição = texto secundário, outros = rótulo de acento — todas
 * via tokens de tema (var(--color-*)), nunca hex fixo.
 */
const FILTERS: Array<{ key: IncidentFilter; label: string; dot: string }> = [
  { key: 'all', label: 'Todos', dot: 'var(--color-accent-light)' },
  { key: 'goals', label: 'Gols', dot: 'var(--color-accent)' },
  { key: 'cards', label: 'Cartões', dot: 'var(--color-amber)' },
  { key: 'substitutions', label: 'Substituições', dot: 'var(--color-text-muted)' },
  { key: 'others', label: 'Outros', dot: 'var(--color-accent-label)' },
];

export default function MatchEventFilter({
  filter,
  onChange,
  counts,
}: {
  filter: IncidentFilter;
  onChange: (filter: IncidentFilter) => void;
  counts: Record<IncidentFilter, number>;
}) {
  return (
    <div className="match-event-filter" role="group" aria-label="Filtrar lances por tipo">
      {FILTERS.map((f) => (
        <button
          key={f.key}
          type="button"
          className={`match-event-filter-chip ${filter === f.key ? 'active' : ''}`}
          aria-pressed={filter === f.key}
          onClick={() => onChange(f.key)}
        >
          <i className="match-event-filter-dot" style={{ background: f.dot }} aria-hidden="true" />
          {f.label}
          <span className="match-event-filter-count">{counts[f.key]}</span>
        </button>
      ))}
    </div>
  );
}
