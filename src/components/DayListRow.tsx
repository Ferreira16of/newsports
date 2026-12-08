import { useMemo } from 'react';
import { Trophy } from 'lucide-react';
import type { Match } from '../types';
import { competitionColor } from './ui';
import { dateLabel, todayStr } from '../lib/format';
import ScoreRow from './ScoreRow';

/**
 * Fileira de um dia (Craft): tile de data à esquerda + os jogos do
 * dia como linhas densas dentro da fileira. Dias sem jogos aparecem
 * como fileiras vazias colapsadas (só o tile + "Sem jogos").
 */
export default function DayListRow({
  date,
  matches,
  id,
}: {
  date: string;
  matches: Match[];
  id?: string;
}) {
  const grouped = useMemo(() => {
    const groups = new Map<string, Match[]>();
    for (const m of matches) {
      const name = m.tournament?.name || 'Outras';
      const list = groups.get(name) ?? [];
      list.push(m);
      groups.set(name, list);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  }, [matches]);

  const d = new Date(`${date}T12:00:00`);
  const isToday = date === todayStr();
  const tomorrow = todayStr(1);
  const dayName = isToday ? 'Hoje' : date === tomorrow ? 'Amanhã' : new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(d);
  const label = dateLabel(date);

  return (
    <section className={`day-row ${isToday ? 'is-today' : ''}`} id={id} aria-label={label}>
      <div className="day-row-tile">
        <b>{d.getDate()}</b>
        <span>{dayName}</span>
        <small>
          {new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(d)}
        </small>
      </div>
      <div className="day-row-matches">
        {matches.length === 0 ? (
          <p className="day-row-empty">Sem jogos</p>
        ) : (
          grouped.map(([name, list]) => (
            <div
              className="day-row-group"
              key={name}
              style={{ '--group-color': competitionColor(name) } as React.CSSProperties}
            >
              <h4>
                <Trophy size={13} /> {name}
                <small>
                  {list.length} {list.length === 1 ? 'jogo' : 'jogos'}
                </small>
              </h4>
              {list.map((m) => (
                <ScoreRow key={String(m.id)} match={m} />
              ))}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
