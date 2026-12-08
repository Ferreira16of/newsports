import type { IncidentFilter } from '../lib/match';

/**
 * Faixa de filtros por tipo de lance (Checkly): chips com bolinha
 * colorida por tipo + rótulo + contagem. Filtro local sobre os
 * incidentes já carregados — não recarrega nada.
 *
 * Cores semânticas, não de marca: gol = acento #635BFF, cartões =
 * âmbar #F5C518, substituição = #8A8F98, outros = #9ECBFF.
 */
const FILTERS: Array<{ key: IncidentFilter; label: string; dot: string }> = [
  { key: 'all', label: 'Todos', dot: '#7A73FF' },
  { key: 'goals', label: 'Gols', dot: '#635BFF' },
  { key: 'cards', label: 'Cartões', dot: '#F5C518' },
  { key: 'substitutions', label: 'Substituições', dot: '#8A8F98' },
  { key: 'others', label: 'Outros', dot: '#9ECBFF' },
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
