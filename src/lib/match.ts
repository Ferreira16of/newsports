import type { Match } from '../types';

/**
 * "Outros jogos da rodada" (MatchDetailView): os outros jogos do
 * mesmo dia e da mesma competição (a lista vem de `getCalendar(dia)`,
 * dado real da API), sem a partida atual, até `limit`.
 *
 * Critério é competição + data, não a string `round`: o calendário
 * agrupa por dia e a rodada nem sempre vem preenchida/consistente na
 * fonte, então filtrar por `round` esconderia jogos reais da mesma
 * rodada. Com nenhum outro jogo no dia, o resultado é `[]` — e a
 * seção some, por desenho (a view só renderiza com `length > 0`).
 */
export function selectRoundMatches(
  matches: Match[],
  currentId: string | number,
  tournamentName: string,
  limit = 3,
): Match[] {
  return matches
    .filter((m) => String(m.id) !== String(currentId) && (m.tournament?.name ?? '') === tournamentName)
    .slice(0, limit);
}
