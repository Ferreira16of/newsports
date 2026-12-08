import type { Match } from '../types';

/** Resultado do fetch do calendário de um dia. */
export interface CalendarDayResult {
  date: string;
  matches: Match[];
}

/**
 * Monta o mapa data → jogos a partir dos resultados por dia.
 * É o mapeamento que a CalendarView usa para alimentar DayStrip,
 * contagens e DayListRow: a chave é a data pedida (AAAA-MM-DD) e o
 * valor é exatamente a lista que a API devolveu para aquele dia —
 * sem filtrar por status nem reagrupar por data de início.
 */
export function buildCalendarMap(results: CalendarDayResult[]): Record<string, Match[]> {
  const map: Record<string, Match[]> = {};
  for (const r of results) {
    map[r.date] = Array.isArray(r.matches) ? r.matches : [];
  }
  return map;
}

/**
 * Mescla os resultados de um refetch no mapa anterior: dias que
 * carregaram com sucesso são substituídos pela lista nova (mesmo que
 * vazia — lista vazia da API é dado real); dias que falharam mantêm
 * os jogos antigos em vez de virarem "0 jogos".
 */
export function mergeCalendarMap(
  prev: Record<string, Match[]>,
  results: Array<CalendarDayResult & { ok: boolean }>,
): Record<string, Match[]> {
  const next: Record<string, Match[]> = { ...prev };
  for (const r of results) {
    if (r.ok) {
      next[r.date] = Array.isArray(r.matches) ? r.matches : [];
    } else if (!(r.date in next)) {
      next[r.date] = [];
    }
  }
  return next;
}
