import type { Match } from '../types';
import { isLive, toMs } from './format';
import { countByStatus, type StatusCounts } from './match';

/**
 * Fonte ÚNICA de verdade das contagens (item 4 da punch list).
 *
 * O problema: o mesmo jogo chegava com DOIS ids diferentes — o
 * calendário ESPN (`espn-401915290`) e o ao vivo Sofascore
 * (`16939023`) — e cada consumidor mesclava por `String(id)` ou não
 * mesclava. Resultado: a home dizia "57 jogos hoje" (calendário 49 +
 * 8 ao vivo duplicados), o widget dizia 49, e /meus-times e a sidebar
 * diziam "0 ao vivo" porque procuravam o id ESPN dentro da lista
 * Sofascore (ou vice-versa). A mescla aqui é por IDENTIDADE do jogo
 * (times + instante de início), não por id de fonte.
 */
export function normalizeTeamName(name: string | undefined | null): string {
  return String(name ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Identidade de um jogo, independente da fonte: mandante + visitante + início. */
export function matchIdentity(m: Match): string {
  const startSec = Math.floor(toMs(m.startTimestamp) / 1000);
  return `${normalizeTeamName(m.homeTeam?.name)}|${normalizeTeamName(m.awayTeam?.name)}|${startSec}`;
}

/**
 * Mescla várias listas de jogos sem duplicar o mesmo jogo que veio de
 * fontes diferentes (ESPN x Sofascore). Em colisão, a versão AO VIVO
 * vence (ela traz placar/minuto atualizados); sem ao vivo, vence a
 * primeira. A ordem é a da primeira aparição.
 */
export function mergeMatches(...lists: Match[][]): Match[] {
  const byId = new Map<string, Match>();
  const byIdentity = new Map<string, Match>();
  const out: Match[] = [];
  const place = (m: Match) => {
    const idKey = `id:${String(m.id)}`;
    const idKeyAlt = `id:${String((m as { externalId?: unknown }).externalId ?? '')}`;
    const identKey = `ident:${matchIdentity(m)}`;
    const existing = byId.get(idKey) ?? byId.get(idKeyAlt) ?? byIdentity.get(identKey);
    if (!existing) {
      byId.set(idKey, m);
      if (idKeyAlt !== idKey) byId.set(idKeyAlt, m);
      byIdentity.set(identKey, m);
      out.push(m);
      return;
    }
    // Colisão: a versão ao vivo vence; a agendada/encerrada não apaga o ao vivo.
    if (isLive(m) && !isLive(existing)) {
      const idx = out.indexOf(existing);
      if (idx >= 0) out[idx] = m;
      byId.set(idKey, m);
      if (idKeyAlt !== idKey) byId.set(idKeyAlt, m);
      byIdentity.set(identKey, m);
    }
  };
  for (const list of lists) for (const m of list ?? []) place(m);
  return out;
}

/** Contagens por estado de UMA lista já mesclada — o mesmo cálculo em toda página. */
export function dayCounts(matches: Match[]): StatusCounts {
  return countByStatus(matches);
}

/** "Ao vivo agora" de uma lista já mesclada (mesmo número em home, /ao-vivo, /meus-times e sidebar). */
export function liveCount(matches: Match[]): number {
  return matches.filter(isLive).length;
}
