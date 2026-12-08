import type { SofaH2HEvent } from '../lib/sofascore';
import { teamNamesCompatible } from '../lib/sofascore';

/**
 * Confrontos anteriores (§11.6): lista dos jogos entre os dois times,
 * mais recentes primeiro, com data, competição e placar — e um resumo
 * de vitórias/empates do ponto de vista dos times desta partida.
 * Só é montado com dado Sofascore real; sem ele, a seção nem aparece.
 * "Streaks" e "Goal distribution" ficam de fora (sem endpoint
 * confirmado para eles).
 */
function formatDate(ts: number): string {
  return new Date(ts * 1000).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function MatchH2H({
  events,
  homeName,
  awayName,
  homeShort,
  awayShort,
}: {
  events: SofaH2HEvent[];
  homeName: string;
  awayName: string;
  homeShort?: string;
  awayShort?: string;
}) {
  if (events.length === 0) return null;
  const sorted = [...events].sort((a, b) => b.startTimestamp - a.startTimestamp).slice(0, 5);
  // O nome do H2H ("Feyenoord") nem sempre é o nome ESPN ("Feyenoord
  // Rotterdam"): a comparação aceita o prefixo com fronteira de palavra.
  const isHome = (name: string) =>
    teamNamesCompatible(name, homeName) ||
    (homeShort ? teamNamesCompatible(name, homeShort) : false);
  const isAway = (name: string) =>
    teamNamesCompatible(name, awayName) ||
    (awayShort ? teamNamesCompatible(name, awayShort) : false);
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  for (const e of events) {
    if (e.homeScore === e.awayScore) {
      draws += 1;
    } else if (
      (isHome(e.homeName) && e.homeScore > e.awayScore) ||
      (isAway(e.awayName) && e.awayScore > e.homeScore)
    ) {
      homeWins += 1;
    } else if (
      (isAway(e.homeName) && e.homeScore > e.awayScore) ||
      (isHome(e.awayName) && e.awayScore > e.homeScore)
    ) {
      awayWins += 1;
    }
  }
  return (
    <div className="match-h2h">
      <p className="match-h2h-summary">
        Nos últimos {events.length} confronto{events.length === 1 ? '' : 's'}: {homeWins} vitória{homeWins === 1 ? '' : 's'} de{' '}
        {homeName}, {draws} empate{draws === 1 ? '' : 's'}, {awayWins} vitória{awayWins === 1 ? '' : 's'} de {awayName}.
      </p>
      <ul>
        {sorted.map((e) => (
          <li key={String(e.id)} className="match-h2h-row">
            <span className="match-h2h-date">{formatDate(e.startTimestamp)}</span>
            <span className="match-h2h-teams">
              {e.homeName} <b>{e.homeScore} x {e.awayScore}</b> {e.awayName}
            </span>
            {e.tournament && <span className="match-h2h-tournament">{e.tournament}</span>}
          </li>
        ))}
      </ul>
      <p className="match-h2h-source">Fonte: Sofascore</p>
    </div>
  );
}
