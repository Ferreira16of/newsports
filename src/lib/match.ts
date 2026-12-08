import type { Incident, Match } from '../types';

/**
 * Filtro local da faixa de lances (MatchDetailView / MatchTimeline):
 * filtra sobre os incidentes já carregados, sem recarregar nada.
 * 'period' (marcador de início/fim de período) cai em 'others' — a
 * timeline já o exclui da lista antes de agrupar por período.
 */
export type IncidentFilter = 'all' | 'goals' | 'cards' | 'substitutions' | 'others';

export function filterIncidentsByType(incidents: Incident[], filter: IncidentFilter): Incident[] {
  if (filter === 'all') return incidents;
  return incidents.filter((i) => {
    switch (filter) {
      case 'goals':
        return i.type === 'goal';
      case 'cards':
        return i.type === 'yellowCard' || i.type === 'redCard' || i.type === 'yellowRedCard';
      case 'substitutions':
        return i.type === 'substitution';
      case 'others':
        return i.type !== 'goal' && i.type !== 'yellowCard' && i.type !== 'redCard' && i.type !== 'yellowRedCard' && i.type !== 'substitution';
    }
  });
}

/** Contagem por tipo (a faixa de filtros mostra Todos (N) + cada tipo). */
export function countIncidentsByType(incidents: Incident[]): Record<IncidentFilter, number> {
  return {
    all: incidents.length,
    goals: filterIncidentsByType(incidents, 'goals').length,
    cards: filterIncidentsByType(incidents, 'cards').length,
    substitutions: filterIncidentsByType(incidents, 'substitutions').length,
    others: filterIncidentsByType(incidents, 'others').length,
  };
}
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
