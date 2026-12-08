import { LayoutGrid, Trophy, Zap } from 'lucide-react';

/**
 * Fileira rolável de círculos (Eventbrite): círculo com ícone + nome
 * abaixo. Filtra o feed/lista ou navega — só aparecem itens com
 * conteúdo real (o pai decide a lista).
 */
export interface ChipItem {
  key: string;
  label: string;
  kind?: 'all' | 'competition' | 'notes';
}

export default function CompetitionChips({
  items,
  active,
  onSelect,
  ariaLabel = 'Filtrar por competição',
}: {
  items: ChipItem[];
  active: string;
  onSelect: (key: string) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="comp-chips" role="group" aria-label={ariaLabel}>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          className={`comp-chip-circle ${active === item.key ? 'active' : ''}`}
          onClick={() => onSelect(item.key)}
          aria-pressed={active === item.key}
        >
          <span className="comp-chip-icon" aria-hidden="true">
            {item.kind === 'all' ? <LayoutGrid size={20} /> : item.kind === 'notes' ? <Zap size={20} /> : <Trophy size={20} />}
          </span>
          <span className="comp-chip-label">{item.label}</span>
        </button>
      ))}
    </div>
  );
}
