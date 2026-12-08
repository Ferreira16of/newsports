import type { Match } from '../types';
import { dateLabel, todayStr } from '../lib/format';
import { groupByTournament } from '../lib/match';
import MatchGroup from './MatchGroup';
import ScoreRow from './ScoreRow';

/**
 * Fileira de um dia (§6, Craft): tile de data à esquerda + os jogos do
 * dia em grupos v2 por competição (cabeçalho com "mostrados/total" e
 * "Ver mais"). Dias sem jogos aparecem como fileiras vazias colapsadas
 * (só o tile + "Sem jogos"). Clicar numa linha abre o painel lateral.
 */
export default function DayListRow({
  date,
  matches,
  id,
  onOpenMatch,
}: {
  date: string;
  matches: Match[];
  id?: string;
  onOpenMatch?: (match: Match) => void;
}) {
  const grouped = groupByTournament(matches);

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
          grouped.map((g) => (
            <MatchGroup
              key={g.name}
              name={g.name}
              country={g.country}
              matches={g.matches}
              pageSize={10}
              defaultOpen
            >
              {(visible) => visible.map((m) => <ScoreRow key={String(m.id)} match={m} onOpen={onOpenMatch} />)}
            </MatchGroup>
          ))
        )}
      </div>
    </section>
  );
}
