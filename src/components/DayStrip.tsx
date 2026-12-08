import { dayChipLabel, todayStr } from '../lib/format';

/** Um dia da faixa: data, contagem de jogos e ponto de ao vivo. */
export interface DayStripDay {
  date: string;
  count?: number;
  hasLive?: boolean;
}

/**
 * Faixa de 7 dias rolável com contagem de jogos e ponto de ao vivo
 * (Craft): usada na home (próximos jogos) e no calendário.
 */
export default function DayStrip({
  days,
  selected,
  onSelect,
  vertical = false,
}: {
  days: DayStripDay[];
  selected: string;
  onSelect: (date: string) => void;
  vertical?: boolean;
}) {
  return (
    <div className={`day-strip ${vertical ? 'vertical' : ''}`} role="group" aria-label="Escolher dia">
      {days.map((d) => {
        const { dow, day } = dayChipLabel(d.date);
        const isToday = d.date === todayStr();
        return (
          <button
            key={d.date}
            type="button"
            className={`day-chip ${selected === d.date ? 'active' : ''}`}
            onClick={() => onSelect(d.date)}
            aria-pressed={selected === d.date}
          >
            <span className="day-chip-dow">
              {isToday ? 'Hoje' : dow}
            </span>
            <b className="day-chip-num">{day}</b>
            {d.hasLive ? (
              <span className="day-chip-live" aria-label="Jogos ao vivo neste dia" />
            ) : d.count !== undefined ? (
              <span className="day-chip-count">{d.count} {d.count === 1 ? 'jogo' : 'jogos'}</span>
            ) : (
              <span className="day-chip-count">—</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
