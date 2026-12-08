import { useEffect, useRef, useState } from 'react';
import type { Incident, Match, MatchLineups, MatchStats } from '../types';
import { isFinished, isLive } from './format';

/**
 * Cliente Sofascore CLIENT-SIDE (§11 da especificação — gate ABERTO
 * 2026-12-08 pelo teste do navegador do Anthony: STATUS+OK com JSON
 * real do evento 16939023, sem erro de CORS, IP residencial passando
 * no challenge).
 *
 * Regras duras:
 * - O fetch parte SEMPRE do navegador do usuário, nunca do servidor
 *   (VM 403, Vercel 403, Supabase pg_net 403 — todos testados).
 * - Dados ESPN continuam como base do servidor; o Sofascore só
 *   ENRIQUECE o detalhe. Cada endpoint falha sozinho e em silêncio —
 *   a página nunca quebra por causa do Sofascore.
 * - Mapeamento ESPN → Sofascore por IDs: nomes normalizados dos dois
 *   times + startTimestamp + torneio. NUNCA busca por nome sozinha.
 *   O caminho para jogos fora do ao vivo é `scheduled-tournaments/
 *   <data>/page/<n>` (lista os torneios do dia, com o id do
 *   uniqueTournament) → `unique-tournament/<id>/scheduled-events/
 *   <data>`. O path antigo `/sport/football/scheduled-events/<data>`
 *   NÃO existe: 404 no crawler em 2026-12-08 e 2026-12-09, e por isso
 *   todo jogo encerrado caía em null (só o ao vivo mapeava, via
 *   events/live). Verificado via crawler 2026-12-08 20:44 UTC: o
 *   scheduled-events do UCL (id 7) traz o Viking x Feyenoord
 *   encerrado (id 16939023, 3-2) como primeiro evento.
 * - Nada aqui é importado pelo servidor (ele não pode chamar o
 *   Sofascore). Os parsers do servidor vivem em server/provider.ts
 *   com os mesmos acertos (§11.4).
 */

export const SOFA_BASE = 'https://www.sofascore.com/api/v1';
/** Mapeamento resolvido fica em cache curto: 15 min (achado) / 5 min (não achado). */
const MAP_TTL_FOUND_MS = 15 * 60 * 1000;
const MAP_TTL_MISS_MS = 5 * 60 * 1000;
const MAP_CACHE_KEY = 'ns-sofa-map';
const FETCH_TIMEOUT_MS = 8_000;

export interface SofaStatItem {
  name: string;
  home: number;
  away: number;
}

export interface SofaStatGroup {
  groupName: string;
  items: SofaStatItem[];
}

export interface SofaH2HEvent {
  id: number;
  startTimestamp: number;
  tournament: string;
  homeName: string;
  awayName: string;
  homeScore: number;
  awayScore: number;
}

export interface SofascoreEnrichment {
  /** Event id Sofascore resolvido, ou null quando o mapeamento falhou. */
  eventId: number | null;
  /** Stats achatadas (donut) — null quando o endpoint falhou. */
  stats: MatchStats | null;
  /** Grupos de estatísticas (§5.4) — [] quando o endpoint falhou. */
  groups: SofaStatGroup[];
  /** Lineups Sofascore — null quando o endpoint falhou. */
  lineups: MatchLineups | null;
  /** Incidentes Sofascore — null quando o endpoint falhou. */
  incidents: Incident[] | null;
  /** Confrontos anteriores — null quando o endpoint falhou/veio vazio. */
  h2h: SofaH2HEvent[] | null;
  status: 'idle' | 'loading' | 'ready' | 'unavailable';
}

/* ------------------------------------------------------------------ */
/* Fetch defensivo                                                     */
/* ------------------------------------------------------------------ */

/** GET JSON no Sofascore; qualquer falha (rede, HTTP, JSON) vira null — nunca lança. */
export async function sofaFetch(path: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${SOFA_BASE}${path}`, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

/* ------------------------------------------------------------------ */
/* Mapeamento ESPN → Sofascore por IDs                                 */
/* ------------------------------------------------------------------ */

/**
 * Normaliza nome de time para casamento: minúsculas, sem acento, sem
 * pontuação, espaços colapsados. "Feyenoord Rotterdam" e "Feyenoord"
 * NÃO casam entre si — por isso o casamento tenta `name` e
 * `shortName` (a ESPN traz shortDisplayName "Feyenoord").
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

function normalizeTournament(name: string | undefined | null): string {
  return normalizeTeamName(name);
}

/** Um nome Sofascore casa com um time ESPN quando bate com `name` ou `shortName`. */
function teamMatches(sofaName: string, espnName: string, espnShort?: string): boolean {
  const s = normalizeTeamName(sofaName);
  if (!s) return false;
  return (
    teamNamesCompatible(s, normalizeTeamName(espnName)) ||
    (espnShort ? teamNamesCompatible(s, normalizeTeamName(espnShort)) : false)
  );
}

/**
 * Compatibilidade de nomes de time: iguais, ou um é o outro sem o
 * sufixo de cidade/qualificador ("Feyenoord" x "Feyenoord Rotterdam").
 * O limite é a fronteira de palavra — "fey" (sigla FEY) NÃO casa com
 * "feyenoord". A ambiguidade que sobra (ex.: "Viking FK" x
 * "Viking FK II") é resolvida pelo resto do casamento (timestamp
 * exato + torneio + os dois times), nunca só pelo nome.
 */
export function teamNamesCompatible(a: string, b: string): boolean {
  const x = normalizeTeamName(a);
  const y = normalizeTeamName(b);
  if (!x || !y) return false;
  if (x === y) return true;
  return x.startsWith(`${y} `) || y.startsWith(`${x} `);
}

function toSeconds(ts: number): number {
  return ts >= 1_000_000_000_000 ? Math.floor(ts / 1000) : ts;
}

function eventMatches(
  ev: Record<string, unknown>,
  match: Match,
): boolean {
  const home = ev.homeTeam as Record<string, unknown> | undefined;
  const away = ev.awayTeam as Record<string, unknown> | undefined;
  if (!home || !away) return false;
  if (!teamMatches(String(home.name ?? ''), match.homeTeam?.name ?? '', match.homeTeam?.shortName)) return false;
  if (!teamMatches(String(away.name ?? ''), match.awayTeam?.name ?? '', match.awayTeam?.shortName)) return false;
  if (Number(ev.startTimestamp ?? 0) !== toSeconds(match.startTimestamp)) return false;
  const tournament = (ev.tournament as Record<string, unknown> | undefined)?.name
    ?? (ev.uniqueTournament as Record<string, unknown> | undefined)?.name;
  const espnTournament = match.tournament?.name ?? '';
  if (!tournament || !espnTournament) return false;
  return normalizeTournament(String(tournament)) === normalizeTournament(espnTournament);
}

function findEventId(events: unknown, match: Match): number | null {
  const list = (events as { events?: unknown })?.events;
  if (!Array.isArray(list)) return null;
  for (const ev of list) {
    if (ev && typeof ev === 'object' && eventMatches(ev as Record<string, unknown>, match)) {
      const id = Number((ev as Record<string, unknown>).id ?? 0);
      if (Number.isFinite(id) && id > 0) return id;
    }
  }
  return null;
}

/* Cache do mapeamento (memória + sessionStorage, TTL curto). */
const mapMemoryCache = new Map<string, { id: number | null; expiresAt: number }>();

/** Limpa o cache de mapeamento (usado pelos testes). */
export function clearSofaMapCache(): void {
  mapMemoryCache.clear();
  try {
    sessionStorage.removeItem(MAP_CACHE_KEY);
  } catch {
    /* sessionStorage indisponível */
  }
}

function readMapCache(key: string): number | null | undefined {
  const mem = mapMemoryCache.get(key);
  if (mem && mem.expiresAt > Date.now()) return mem.id;
  try {
    const raw = sessionStorage.getItem(MAP_CACHE_KEY);
    if (!raw) return undefined;
    const store = JSON.parse(raw) as Record<string, { id: number | null; expiresAt: number }>;
    const entry = store[key];
    if (entry && entry.expiresAt > Date.now()) return entry.id;
  } catch {
    /* cache corrompido — ignora */
  }
  return undefined;
}

function writeMapCache(key: string, id: number | null): void {
  const expiresAt = Date.now() + (id ? MAP_TTL_FOUND_MS : MAP_TTL_MISS_MS);
  mapMemoryCache.set(key, { id, expiresAt });
  try {
    const raw = sessionStorage.getItem(MAP_CACHE_KEY);
    const store = (raw ? JSON.parse(raw) : {}) as Record<string, { id: number | null; expiresAt: number }>;
    store[key] = { id, expiresAt };
    sessionStorage.setItem(MAP_CACHE_KEY, JSON.stringify(store));
  } catch {
    /* sessionStorage indisponível — o cache em memória basta */
  }
}

function dateStrOf(tsMs: number, utc: boolean): string {
  const d = new Date(tsMs);
  const y = utc ? d.getUTCFullYear() : d.getFullYear();
  const m = String((utc ? d.getUTCMonth() : d.getMonth()) + 1).padStart(2, '0');
  const day = String(utc ? d.getUTCDate() : d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Resolve o event id Sofascore de um jogo. Id numérico já é Sofascore
 * (retorna direto). Id `espn-*`: busca a lista live (se o jogo está ao
 * vivo) e, para qualquer estado, a lista do dia do torneio
 * (`scheduled-tournaments` → `unique-tournament/.../scheduled-events`)
 * no navegador e casa por times + timestamp + torneio. O torneio é
 * só um filtro para escolher qual lista buscar — o casamento final
 * continua sendo `eventMatches` (times + timestamp + torneio).
 * Retorna null quando não casa — sem adivinhação.
 */
export async function resolveSofascoreEventId(match: Match): Promise<number | null> {
  const rawId = String(match.id ?? '');
  if (/^\d{1,20}$/.test(rawId)) return Number(rawId);
  const cacheKey = rawId;
  const cached = readMapCache(cacheKey);
  if (cached !== undefined) return cached;

  const startMs = toSeconds(match.startTimestamp) * 1000;
  const dates = Array.from(new Set([dateStrOf(startMs, true), dateStrOf(startMs, false)]));

  // 1) Ao vivo: a lista live contém o jogo.
  if (isLive(match)) {
    const found = findEventId(await sofaFetch('/sport/football/events/live'), match);
    if (found) {
      writeMapCache(cacheKey, found);
      console.info('[sofascore] mapeamento ok', { match: rawId, eventId: found, via: '/sport/football/events/live' });
      return found;
    }
  }

  // 2) Encerrado/agendado (e ao vivo que a lista live não trouxe):
  //    o path antigo `/sport/football/scheduled-events/<data>` NÃO
  //    existe (404 no crawler em 2026-12-08 e 2026-12-09). O caminho
  //    real é em dois passos: acha o uniqueTournament do dia pelo
  //    nome e busca os eventos dele na data.
  for (const date of dates) {
    const uniqueId = await resolveUniqueTournamentId(date, match.tournament?.name ?? '');
    if (!uniqueId) continue;
    const path = `/unique-tournament/${uniqueId}/scheduled-events/${date}`;
    const found = findEventId(await sofaFetch(path), match);
    if (found) {
      writeMapCache(cacheKey, found);
      console.info('[sofascore] mapeamento ok', { match: rawId, eventId: found, via: path });
      return found;
    }
  }
  writeMapCache(cacheKey, null);
  // Diagnóstico: o que foi tentado (sem o volume de cada lista — o
  // path em dois passos já diz onde parou).
  console.info('[sofascore] mapeamento falhou', { match: rawId, datas: dates, torneio: match.tournament?.name ?? '' });
  return null;
}

/**
 * `scheduled-tournaments/<data>/page/<n>`: lista os torneios com
 * jogos na data, cada um com `uniqueTournament.{id, name}`. Devolve
 * as entradas e se há próxima página (a lista é paginada por
 * prioridade — a UCL vem na página 1, ligas menores depois).
 */
export function parseScheduledTournaments(data: unknown): {
  entries: Array<{ id: number; name: string }>;
  hasNextPage: boolean;
} {
  const d = data as { scheduled?: unknown; hasNextPage?: unknown } | null;
  const list = Array.isArray(d?.scheduled) ? d.scheduled : [];
  const entries: Array<{ id: number; name: string }> = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const ut = (r.uniqueTournament ?? {}) as Record<string, unknown>;
    const t = (r.tournament ?? {}) as Record<string, unknown>;
    const id = Number(ut.id ?? 0);
    const name = String(ut.name ?? t.name ?? '').trim();
    if (Number.isFinite(id) && id > 0 && name) entries.push({ id, name });
  }
  return { entries, hasNextPage: d?.hasNextPage === true };
}

/** Páginas de scheduled-tournaments consultadas no máximo (evita loop longo). */
const SCHEDULED_TOURNAMENT_PAGES_MAX = 5;

/**
 * Acha o id do uniqueTournament Sofascore pelo nome do torneio ESPN
 * (igualdade normalizada), varrendo as páginas do dia. Null quando o
 * torneio não aparece no dia — o mapeamento do jogo então falha
 * (null) sem adivinhar. O nome aqui é só filtro de lista: o casamento
 * do jogo continua sendo `eventMatches`.
 */
export async function resolveUniqueTournamentId(date: string, tournamentName: string): Promise<number | null> {
  const wanted = normalizeTournament(tournamentName);
  if (!wanted) return null;
  for (let page = 1; page <= SCHEDULED_TOURNAMENT_PAGES_MAX; page += 1) {
    const data = await sofaFetch(`/sport/football/scheduled-tournaments/${date}/page/${page}`);
    if (!data) return null;
    const { entries, hasNextPage } = parseScheduledTournaments(data);
    const hit = entries.find((e) => normalizeTournament(e.name) === wanted);
    if (hit) return hit.id;
    if (!hasNextPage) return null;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Parsers (puros — testados sem rede)                                 */
/* ------------------------------------------------------------------ */

function parseStatValue(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const n = parseFloat(v.replace('%', '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

type SofaStatisticsPayload = {
  statistics?: Array<{ period?: unknown; groups?: Array<{ groupName?: unknown; statisticsItems?: Array<{ name?: unknown; home?: unknown; away?: unknown }> }> }>;
};

/**
 * Estatísticas Sofascore: usa o período ALL (`statistics[0]`, ou a
 * entrada com `period === 'ALL'`). Devolve os grupos na íntegra (para
 * os cartões por grupo, §5.4) e a versão achatada (para o donut).
 * Aplica os acertos §11.4: "Passes" (não "Total passes") e
 * "Accurate passes" sem % (número puro) — por isso `passAccuracy`
 * no flat é DERIVADO: 100 * accurate/total, nunca a contagem crua
 * (327/473 viraria "327%" no `MatchStatsGroups`). Sem denominador,
 * fica [0, 0] (sem % inventada).
 */
export function parseSofaStatistics(data: unknown): { groups: SofaStatGroup[]; flat: MatchStats | null } | null {
  const d = data as SofaStatisticsPayload | null;
  const periods = d?.statistics;
  if (!Array.isArray(periods) || periods.length === 0) return null;
  const all = periods.find((p) => String(p?.period ?? '').toUpperCase() === 'ALL') ?? periods[0];
  const rawGroups = all?.groups;
  if (!Array.isArray(rawGroups) || rawGroups.length === 0) return null;

  const groups: SofaStatGroup[] = [];
  for (const g of rawGroups) {
    const items: SofaStatItem[] = [];
    for (const it of g?.statisticsItems ?? []) {
      const name = String(it?.name ?? '').trim();
      if (!name) continue;
      items.push({ name, home: parseStatValue(it?.home), away: parseStatValue(it?.away) });
    }
    if (items.length > 0) {
      groups.push({ groupName: String(g?.groupName ?? '').trim() || 'Estatísticas', items });
    }
  }
  if (groups.length === 0) return null;

  const flat: MatchStats = {
    possession: [0, 0],
    shotsTotal: [0, 0],
    shotsOnTarget: [0, 0],
    corners: [0, 0],
    fouls: [0, 0],
    yellowCards: [0, 0],
    redCards: [0, 0],
    passes: [0, 0],
    passAccuracy: [0, 0],
  };
  let seen = 0;
  const byName = new Map<string, [number, number]>();
  for (const g of groups) {
    for (const it of g.items) byName.set(it.name.toLowerCase(), [it.home, it.away]);
  }
  const pick = (...names: string[]): [number, number] | undefined => {
    for (const n of names) {
      const v = byName.get(n.toLowerCase());
      if (v) return v;
    }
    return undefined;
  };
  const set = (key: keyof MatchStats, ...names: string[]) => {
    const v = pick(...names);
    if (v) {
      (flat as unknown as Record<string, [number, number]>)[key] = v;
      seen += 1;
    }
  };
  set('possession', 'Ball possession');
  set('shotsTotal', 'Total shots');
  set('shotsOnTarget', 'Shots on target');
  set('corners', 'Corner kicks', 'Corners');
  set('fouls', 'Fouls');
  set('yellowCards', 'Yellow cards');
  set('redCards', 'Red cards');
  set('passes', 'Passes', 'Total passes');
  // "Accurate passes" no Sofascore é CONTAGEM (ex.: 327/473 no jogo
  // final), não % — o flat guarda a precisão DERIVADA (100*acc/total),
  // porque `MatchStatsGroups` formata "Accurate passes" com `%`.
  const accurate = pick('Accurate passes');
  const total = pick('Passes', 'Total passes');
  if (accurate && total && total[0] > 0 && total[1] > 0) {
    flat.passAccuracy = [Math.round((100 * accurate[0]) / total[0]), Math.round((100 * accurate[1]) / total[1])];
    seen += 1;
  }
  const big = pick('Big chances');
  if (big) {
    flat.bigChances = big;
    seen += 1;
  }
  return { groups, flat: seen > 0 ? flat : null };
}

/**
 * Cartões por grupo a partir dos stats ESPN — o plano B quando o
 * Sofascore não resolve (ou ainda não resolveu). Agrupa o `MatchStats`
 * que o servidor já serve (`parseEspnStatistics`, 9 campos reais do
 * boxscore do summary) nas categorias do Sofascore, com os mesmos
 * nomes em inglês para o `MatchStatsGroups` traduzir.
 *
 * Ausências honestas (nunca 0 inventado):
 * - bigChances/xG: a ESPN não tem — os itens nem existem aqui.
 * - Goleiro: `saves` existe no boxscore bruto, mas o servidor não o
 *   repassa no `MatchStats` — sem dado no cliente, sem grupo.
 * - Duelos: a ESPN não traz duelos no boxscore — sem grupo.
 * - Impedimentos: idem (`offsides` fica no boxscore, fora do
 *   `MatchStats`). Goleiro/Duelos/impedimentos dependem de o servidor
 *   passar a repassar esses campos (fora deste worker: provider.ts).
 */
export function espnStatsToGroups(stats: MatchStats | null): SofaStatGroup[] {
  if (!stats) return [];
  const item = (name: string, pair: [number, number]): SofaStatItem => ({ name, home: pair[0], away: pair[1] });
  const groups: SofaStatGroup[] = [];
  const push = (groupName: string, items: SofaStatItem[]) => {
    if (items.length > 0) groups.push({ groupName, items });
  };
  push('Match overview', [
    item('Ball possession', stats.possession),
    item('Total shots', stats.shotsTotal),
    item('Shots on target', stats.shotsOnTarget),
    item('Corner kicks', stats.corners),
    item('Fouls', stats.fouls),
  ]);
  push('Shots', [
    item('Total shots', stats.shotsTotal),
    item('Shots on target', stats.shotsOnTarget),
  ]);
  push('Attack', [
    item('Corner kicks', stats.corners),
    item('Fouls', stats.fouls),
  ]);
  push('Passes', [
    item('Passes', stats.passes),
    item('Accurate passes', stats.passAccuracy),
  ]);
  push('Defending', [
    item('Fouls', stats.fouls),
    item('Yellow cards', stats.yellowCards),
    item('Red cards', stats.redCards),
  ]);
  return groups;
}

/**
 * Estatísticas de UMA fonte por jogo (Rodada 3, item 3): o donut e
 * os cartões por grupo sempre vêm da mesma fonte — a vencedora — e
 * nunca um de cada. O Sofascore vence quando traz o par completo
 * (flat + grupos, parseados juntos do mesmo payload); senão a ESPN
 * vale por inteiro (flat do servidor + espnStatsToGroups). Sem dado
 * nas duas, null — a seção mostra "indisponível", nunca 0 inventado.
 *
 * Por que o Sofascore vence as stats quando responde: no jogo
 * Viking 3x2 as duas fontes concordam em todos os campos
 * comparáveis (posse 42,3/57,7 ESPN x 42/58 Sofascore, chutes 22x21,
 * escanteios 4x5, faltas 15x14, passes 395x538 — medido 2026-12-08
 * 21:01 UTC) e o Sofascore acrescenta bigChances/xG, que a ESPN não
 * tem. A divergência da rodada 2 (posse 54/46, chutes 13x17) não se
 * reproduz em nenhuma das duas fontes com dado fresco — não era
 * nenhuma das duas listas finais.
 */
export interface ResolvedMatchStats {
  stats: MatchStats | null;
  groups: SofaStatGroup[];
  source: 'Sofascore' | 'ESPN' | null;
}

export function resolveMatchStats(
  sofa: { stats: MatchStats | null; groups: SofaStatGroup[] },
  espnStats: MatchStats | null,
): ResolvedMatchStats {
  if (sofa.stats && sofa.groups.length > 0) {
    return { stats: sofa.stats, groups: sofa.groups, source: 'Sofascore' };
  }
  if (espnStats) {
    return { stats: espnStats, groups: espnStatsToGroups(espnStats), source: 'ESPN' };
  }
  return { stats: null, groups: [], source: null };
}

/**
 * Lineups Sofascore: titulares + reservas, com `shirtNumber` (não
 * `jerseyNumber`, que é string — §11.4), `rating` quando vier, e o id
 * Sofascore do jogador (`idSource: 'sofascore'`, `sofaId` = id) para a
 * cadeia de foto. Sem `formationPlace` na fonte — o campo espelhado
 * continua dependendo do `formationPlace` ESPN (sem ele, lista).
 */
export function parseSofaLineups(data: unknown): MatchLineups | null {
  const d = data as {
    home?: { formation?: unknown; coach?: { name?: unknown } | string; players?: Array<Record<string, unknown>> };
    away?: { formation?: unknown; coach?: { name?: unknown } | string; players?: Array<Record<string, unknown>> };
  } | null;
  if (!d || !Array.isArray(d.home?.players) || !Array.isArray(d.away?.players)) return null;
  const pos = (p: unknown): 'G' | 'D' | 'M' | 'A' => {
    const v = String(p ?? '').toUpperCase();
    if (v === 'G') return 'G';
    if (v === 'D') return 'D';
    if (v === 'M') return 'M';
    return 'A';
  };
  const mapSide = (side: NonNullable<typeof d.home>): MatchLineups['home'] => {
    const starting: MatchLineups['home']['starting'] = [];
    const bench: MatchLineups['home']['bench'] = [];
    for (const entry of side.players ?? []) {
      // Lesionado/ausente (`type: 'missing'`, ex.: Roseth e Bjørshol
      // no Viking x Feyenoord) não está no elenco do jogo: sem o
      // filtro ele caía em `starting` (11 + 2 = 13 titulares) e o
      // campo nem montava quando só havia o lineups Sofascore.
      if (entry.type === 'missing') continue;
      const player = (entry.player ?? {}) as Record<string, unknown>;
      const numRaw = entry.shirtNumber ?? player.shirtNumber ?? entry.jerseyNumber ?? player.jerseyNumber;
      const num = typeof numRaw === 'number' ? numRaw : parseInt(String(numRaw ?? ''), 10);
      const ratingRaw = player.rating ?? entry.rating;
      const rating = typeof ratingRaw === 'number' && Number.isFinite(ratingRaw) ? ratingRaw : undefined;
      const idNum = Number(player.id ?? 0);
      const pl: MatchLineups['home']['starting'][number] = {
        id: Number.isFinite(idNum) && idNum > 0 ? idNum : String(player.id ?? ''),
        name: String(player.name ?? 'Jogador'),
        number: Number.isFinite(num) ? num : 0,
        position: pos(player.position),
        ...(rating !== undefined ? { rating } : {}),
        ...(player.captain === true || entry.captain === true ? { captain: true } : {}),
        ...(Number.isFinite(idNum) && idNum > 0 ? { sofaId: idNum, idSource: 'sofascore' as const } : {}),
      };
      if (entry.substitute === true) bench.push(pl);
      else starting.push(pl);
    }
    const coach = typeof side.coach === 'string' ? side.coach : (side.coach as { name?: unknown } | undefined)?.name;
    return {
      formation: String(side.formation ?? ''),
      starting,
      bench,
      ...(typeof coach === 'string' && coach ? { coach } : {}),
    };
  };
  const home = mapSide(d.home);
  const away = mapSide(d.away);
  if (home.starting.length === 0 && away.starting.length === 0) return null;
  return { home, away };
}

function mapSofaIncidentType(raw: Record<string, unknown>): Incident['type'] {
  const t = String(raw.incidentType ?? raw.type ?? '').toLowerCase();
  if (t === 'goal') return 'goal';
  if (t === 'card') {
    const cls = String(raw.incidentClass ?? raw.cardColor ?? '').toLowerCase();
    if (cls.includes('red') && cls.includes('yellow')) return 'yellowRedCard';
    if (cls.includes('red')) return 'redCard';
    return 'yellowCard';
  }
  if (t === 'yellowcard') return 'yellowCard';
  if (t === 'redcard') return 'redCard';
  if (t === 'yellowredcard') return 'yellowRedCard';
  if (t === 'substitution' || t === 'sub') return 'substitution';
  if (t === 'var') return 'var';
  if (t === 'penaltymissed' || t === 'penalty_missed') return 'penaltyMissed';
  return 'period';
}

/** Incidentes Sofascore → tipo Incident do app (gols, cartões, subs, VAR, pênalti perdido). */
export function parseSofaIncidents(data: unknown): Incident[] {
  const list = Array.isArray(data) ? data : (data as { incidents?: unknown })?.incidents;
  if (!Array.isArray(list)) return [];
  const out: Incident[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const player = (r.player ?? {}) as Record<string, unknown>;
    const assist1 = (r.assist1 ?? {}) as Record<string, unknown>;
    const playerIn = (r.playerIn ?? {}) as Record<string, unknown>;
    const playerOut = (r.playerOut ?? {}) as Record<string, unknown>;
    const time = Number(r.time ?? r.minute ?? 0);
    if (!Number.isFinite(time)) continue;
    out.push({
      id: r.id !== undefined ? (r.id as number | string) : `${time}-${String(r.incidentType ?? 'period')}`,
      type: mapSofaIncidentType(r),
      time,
      ...(r.addedTime !== undefined ? { addedTime: Number(r.addedTime) } : {}),
      isHome: Boolean(r.isHome ?? r.isHomeTeam),
      ...(player.name ? { player: { id: player.id as number | string | undefined, name: String(player.name) } } : {}),
      ...(assist1.name ? { assist1: { id: assist1.id as number | string | undefined, name: String(assist1.name) } } : {}),
      ...(playerIn.name ? { playerIn: { id: playerIn.id as number | string | undefined, name: String(playerIn.name) } } : {}),
      ...(playerOut.name ? { playerOut: { id: playerOut.id as number | string | undefined, name: String(playerOut.name) } } : {}),
      ...(r.homeScore !== undefined ? { homeScore: Number(r.homeScore) } : {}),
      ...(r.awayScore !== undefined ? { awayScore: Number(r.awayScore) } : {}),
      ...(typeof r.reason === 'string' ? { reason: r.reason } : {}),
      ...(typeof r.text === 'string' ? { text: r.text } : {}),
    });
  }
  return out;
}

/**
 * H2H Sofascore: confrontos anteriores. O endpoint
 * `/event/{id}/h2h/events` NÃO foi verificado via crawler — o parse é
 * defensivo e só aceita eventos com os dois times + placar numérico.
 * Sem dado válido, retorna null (a seção nem aparece).
 */
export function parseSofaH2H(data: unknown): SofaH2HEvent[] | null {
  const list = Array.isArray(data) ? data : (data as { events?: unknown })?.events;
  if (!Array.isArray(list)) return null;
  const out: SofaH2HEvent[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const home = (r.homeTeam ?? {}) as Record<string, unknown>;
    const away = (r.awayTeam ?? {}) as Record<string, unknown>;
    const hs = (r.homeScore ?? {}) as Record<string, unknown>;
    const as = (r.awayScore ?? {}) as Record<string, unknown>;
    const homeScore = Number(hs.current ?? hs.display);
    const awayScore = Number(as.current ?? as.display);
    const ts = Number(r.startTimestamp ?? 0);
    if (!home.name || !away.name || !Number.isFinite(homeScore) || !Number.isFinite(awayScore) || !ts) continue;
    const tournament = (r.tournament as Record<string, unknown> | undefined)?.name
      ?? (r.uniqueTournament as Record<string, unknown> | undefined)?.name;
    out.push({
      id: Number(r.id ?? 0),
      startTimestamp: ts,
      tournament: String(tournament ?? ''),
      homeName: String(home.name),
      awayName: String(away.name),
      homeScore,
      awayScore,
    });
  }
  return out.length > 0 ? out : null;
}

/* ------------------------------------------------------------------ */
/* Merge com a base ESPN                                               */
/* ------------------------------------------------------------------ */

/**
 * Enriquece os jogadores ESPN com o id Sofascore (para a foto):
 * casa por nome normalizado + número da camisa, por time. Sem
 * casamento, o jogador fica como está (foto ESPN → iniciais).
 * Também passa a formação da fonte (Sofascore) para o rótulo — a
 * formação derivada só vale quando a fonte não traz a string.
 */
export function enrichLineupsWithSofaPhotos(espn: MatchLineups, sofa: MatchLineups): MatchLineups {
  const enrichSide = (
    espnSide: MatchLineups['home'],
    sofaSide: MatchLineups['home'],
  ): MatchLineups['home'] => {
    const byKey = new Map<string, number>();
    for (const p of [...sofaSide.starting, ...sofaSide.bench]) {
      if (p.sofaId) byKey.set(`${normalizeTeamName(p.name)}|${p.number}`, p.sofaId);
    }
    const enrich = (p: MatchLineups['home']['starting'][number]) => {
      const sofaId = byKey.get(`${normalizeTeamName(p.name)}|${p.number}`);
      return sofaId ? { ...p, sofaId } : p;
    };
    return {
      formation: sofaSide.formation || espnSide.formation,
      starting: espnSide.starting.map(enrich),
      bench: espnSide.bench.map(enrich),
      coach: espnSide.coach ?? sofaSide.coach,
    };
  };
  return {
    home: enrichSide(espn.home, sofa.home),
    away: enrichSide(espn.away, sofa.away),
  };
}

/**
 * Nomes de jogador entre fontes: a ESPN e o Sofascore escrevem o
 * mesmo jogador de formas diferentes ("Zlatko Tripic" x "Zlatko
 * Tripić", "Herman Haugen" x "Herman Johan Haugen", "Shaqueel Van
 * Persie" x "Shaqueel van Persie") — sem normalizar, a mesma
 * substituição aparecia duas vezes (12 subs num jogo de 9, no
 * fixture real). Compara normalizado (caixa, acento, espaços) e
 * aceita quando as palavras de um nome estão contidas nas do outro
 * (nome do meio a mais ou a menos). Só vale ENTRE fontes — dentro
 * de uma fonte o nome não varia e a comparação continua exata.
 */
function playerNamesMatch(a: string, b: string): boolean {
  const x = normalizeTeamName(a);
  const y = normalizeTeamName(b);
  if (!x || !y) return x === y;
  if (x === y) return true;
  const wx = new Set(x.split(' '));
  const wy = new Set(y.split(' '));
  const subset = (small: Set<string>, big: Set<string>) => [...small].every((w) => big.has(w));
  return subset(wx, wy) || subset(wy, wx);
}

/**
 * União de lances ESPN + Sofascore com deduplicação por
 * minuto + tipo + jogador (entra/sai na substituição). Nenhum lance
 * some: o que só a ESPN tem continua, o que só o Sofascore tem entra
 * (cartões e substituições em tempo real).
 *
 * REGRA DE OURO (Rodada 3, item 3 — Viking 3x2): os GOLS nunca se
 * somam entre fontes. A ESPN é a fonte vencedora da atribuição (base
 * do servidor, alimenta match_events/polling/notificações e foi
 * confirmada por terceiros — Flashscore, USA Today, PitchLab — em
 * 2026-12-08); o Sofascore só ADICIONA o que a ESPN não tem. Dois
 * gols são o MESMO evento quando caem no mesmo minuto (±1', pois a
 * ESPN e o Sofascore rotulam o mesmo gol com minutos vizinhos) do
 * mesmo lado — mesmo com artilheiro DIFERENTE. Sem essa regra, o
 * conflito real deste jogo (ESPN: Askildsen 13', Christiansen 19',
 * Read 25', Stensness 77', Valente 87' x Sofascore na rodada 2:
 * Christiansen 13'/25', Heggheim 19', Slory 77', Christiansen 87')
 * virava 10 gols num 3x2: o merge antigo exigia o mesmo nome de
 * jogador e mantinha as duas versões.
 *
 * Como decidir "o mesmo gol": cada gol ESPN só absorve UM gol
 * Sofascore. Primeira passada: quem tem placar corrido que bate com
 * o placar implícito daquele gol ESPN (ordem cronológica da lista
 * ESPN) reivindica o minuto. Segunda passada: o resto reivindica o
 * minuto livre mais próximo — ou é duplicata de um minuto já
 * reivindicado (mesmo placar corrido), ou é gol novo. Sem a segunda
 * passada, um gol Sofascore com placar corrido incompatível (lista
 * ESPN incompleta, placar implícito errado) seria tratado como gol
 * novo e duplicava; e sem a primeira, dois gols REAIS no mesmo
 * minuto não sobreviveriam (o segundo tem placar corrido diferente
 * e não reivindica o minuto — entra como novo). O duplicado
 * Sofascore só enriquece o gol mantido: placar corrido e
 * assistência, que a ESPN não traz.
 *
 * `finalScore` (só para jogo ENCERRADO — a view passa só quando
 * isFinished): segunda trava — nunca mais gols por lado que o
 * placar final; o excedente Sofascore cai (a lista ESPN já vem
 * reconciliada do servidor). Ao vivo não se passa finalScore: o
 * Sofascore pode ter um gol que a ESPN ainda não polou.
 */
export function mergeIncidents(
  espn: Incident[],
  sofa: Incident[],
  finalScore?: { home: number; away: number },
): Incident[] {
  const who = (i: Incident) => i.player?.name ?? i.playerIn?.name ?? '';
  // Mesmo lance, minuto EXATO (dentro de uma fonte o minuto não varia).
  const sameExact = (a: Incident, b: Incident): boolean => {
    if (a.type !== b.type || a.isHome !== b.isHome || a.time !== b.time) return false;
    if (who(a) !== who(b)) return false;
    if (a.type === 'substitution' && (a.playerOut?.name ?? '') !== (b.playerOut?.name ?? '')) return false;
    return true;
  };
  // Mesmo lance entre FONTES (não-gols): a tolerância de ±1' só vale
  // aqui (o minuto ESPN x Sofascore varia 1'); dois lances do mesmo
  // jogador com 1' de diferença NA MESMA fonte continuam sendo dois.
  // Os nomes comparam normalizados (playerNamesMatch).
  const sameCrossSource = (a: Incident, b: Incident): boolean => {
    if (a.type !== b.type || a.isHome !== b.isHome) return false;
    if (!playerNamesMatch(who(a), who(b))) return false;
    if (a.type === 'substitution' && !playerNamesMatch(a.playerOut?.name ?? '', b.playerOut?.name ?? '')) return false;
    return Math.abs(a.time - b.time) <= 1;
  };
  // Placar corrido implícito de cada gol ESPN, na ordem cronológica
  // da lista ESPN (o n-ésimo gol deixa o placar com os gols de cada
  // lado que já aconteceram até ele).
  const espnGoals = [...espn]
    .filter((i) => i.type === 'goal')
    .sort((a, b) => a.time - b.time || (a.addedTime ?? 0) - (b.addedTime ?? 0));
  const implied = new Map<Incident, { home: number; away: number }>();
  {
    let home = 0;
    let away = 0;
    for (const g of espnGoals) {
      if (g.isHome) home += 1;
      else away += 1;
      implied.set(g, { home, away });
    }
  }
  const runningAgrees = (espnGoal: Incident, sofaGoal: Incident): boolean => {
    if (sofaGoal.homeScore === undefined || sofaGoal.awayScore === undefined) return false;
    const run = implied.get(espnGoal);
    return run !== undefined && run.home === sofaGoal.homeScore && run.away === sofaGoal.awayScore;
  };
  const out: Incident[] = [];
  // Gols Sofascore adicionados como evento novo (para a trava do
  // placar final saber o que pode cortar sem tocar na ESPN).
  const sofaAddedGoals = new Set<Incident>();
  const add = (i: Incident, crossSource: boolean): Incident | null => {
    const dup = out.find((o) => (crossSource ? sameCrossSource(o, i) : sameExact(o, i)));
    if (dup) {
      if (dup.homeScore === undefined && i.homeScore !== undefined) {
        dup.homeScore = i.homeScore;
        dup.awayScore = i.awayScore;
      }
      return dup;
    }
    const copy = { ...i };
    out.push(copy);
    return copy;
  };
  // A ESPN entra primeiro, inteira — é a vencedora da atribuição.
  const keptEspnGoal = new Map<Incident, Incident>();
  for (const i of espn) {
    const kept = add(i, false);
    if (i.type === 'goal' && kept) keptEspnGoal.set(i, kept);
  }
  // Gols: cada gol ESPN absorve no máximo um gol Sofascore.
  const sofaGoals = sofa.filter((s) => s.type === 'goal');
  const claimed = new Set<Incident>();
  const dupOf = new Map<Incident, Incident>();
  const enrichKeptGoal = (espnGoal: Incident, s: Incident): void => {
    const kept = keptEspnGoal.get(espnGoal);
    if (!kept) return;
    if (kept.homeScore === undefined && s.homeScore !== undefined) {
      kept.homeScore = s.homeScore;
      kept.awayScore = s.awayScore;
    }
    if (!kept.assist1 && s.assist1) kept.assist1 = { ...s.assist1 };
  };
  const findSlot = (s: Incident, mode: 'score' | 'minute'): Incident | undefined => {
    const candidates = espnGoals.filter(
      (g) => !claimed.has(g) && g.isHome === s.isHome && Math.abs(g.time - s.time) <= 1,
    );
    if (candidates.length === 0) return undefined;
    if (mode === 'score') {
      return candidates.find((g) => runningAgrees(g, s));
    }
    candidates.sort((a, b) => Math.abs(a.time - s.time) - Math.abs(b.time - s.time));
    return candidates[0];
  };
  // Passada 1: placar corrido confirmado reivindica o minuto.
  for (const s of sofaGoals) {
    const slot = findSlot(s, 'score');
    if (slot) {
      claimed.add(slot);
      dupOf.set(s, slot);
    }
  }
  // Passada 2: o resto — ou é duplicata de um minuto já reivindicado
  // (mesmo placar corrido), ou reivindica o minuto livre mais
  // próximo, ou é gol novo.
  for (const s of sofaGoals) {
    if (dupOf.has(s)) continue;
    if (s.homeScore !== undefined && s.awayScore !== undefined) {
      const agreed = espnGoals.find((g) => g.isHome === s.isHome && Math.abs(g.time - s.time) <= 1 && runningAgrees(g, s));
      if (agreed) {
        dupOf.set(s, agreed);
        continue;
      }
    }
    const slot = findSlot(s, 'minute');
    if (slot) {
      claimed.add(slot);
      dupOf.set(s, slot);
    }
  }
  for (const s of sofa) {
    if (s.type === 'goal') {
      const owner = dupOf.get(s);
      if (owner) {
        // Mesmo gol, atribuição ESPN vence. O duplicado Sofascore só
        // enriquece o gol mantido: placar corrido e assistência.
        enrichKeptGoal(owner, s);
        continue;
      }
      // Gol só do Sofascore (a ESPN não o tem): entra — a trava do
      // placar final abaixo corta se ele estourar o placar.
      const copy = { ...s };
      out.push(copy);
      sofaAddedGoals.add(copy);
      continue;
    }
    add(s, true);
  }
  // Trava do placar final (só jogo encerrado): nunca mais gols por
  // lado que o placar — corta só os gols Sofascore excedentes, do
  // último para o primeiro, nunca os da ESPN.
  if (finalScore) {
    for (const side of [true, false] as const) {
      const limit = side ? finalScore.home : finalScore.away;
      let excess = out.filter((i) => i.type === 'goal' && i.isHome === side).length - limit;
      if (excess <= 0) continue;
      for (let idx = out.length - 1; idx >= 0 && excess > 0; idx -= 1) {
        const g = out[idx];
        if (g.type === 'goal' && g.isHome === side && sofaAddedGoals.has(g)) {
          out.splice(idx, 1);
          excess -= 1;
        }
      }
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Hook — enriquecimento do detalhe                                    */
/* ------------------------------------------------------------------ */

const EMPTY: SofascoreEnrichment = {
  eventId: null,
  stats: null,
  groups: [],
  lineups: null,
  incidents: null,
  h2h: null,
  status: 'idle',
};

async function fetchSofaDetail(eventId: number): Promise<Omit<SofascoreEnrichment, 'eventId' | 'status'>> {
  const [statsRaw, lineupsRaw, incidentsRaw, h2hRaw] = await Promise.all([
    sofaFetch(`/event/${eventId}/statistics`),
    sofaFetch(`/event/${eventId}/lineups`),
    sofaFetch(`/event/${eventId}/incidents`),
    sofaFetch(`/event/${eventId}/h2h/events`),
  ]);
  const parsedStats = statsRaw ? parseSofaStatistics(statsRaw) : null;
  return {
    stats: parsedStats?.flat ?? null,
    groups: parsedStats?.groups ?? [],
    lineups: lineupsRaw ? parseSofaLineups(lineupsRaw) : null,
    incidents: incidentsRaw ? parseSofaIncidents(incidentsRaw) : null,
    h2h: h2hRaw ? parseSofaH2H(h2hRaw) : null,
  };
}

/**
 * Enriquecimento Sofascore do detalhe: resolve o event id uma vez
 * (cache curto) e busca os 4 endpoints em paralelo; reatualiza a cada
 * 15 s enquanto o jogo está ao vivo ou agendado (encerrado: uma vez
 * só). Cada endpoint falha sozinho — o estado parcial continua válido.
 */
export function useSofascoreEnrichment(match: Match | null): SofascoreEnrichment {
  const [state, setState] = useState<SofascoreEnrichment>(EMPTY);
  const eventIdRef = useRef<number | null>(null);
  const lastMatchIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!match) {
      eventIdRef.current = null;
      lastMatchIdRef.current = null;
      setState(EMPTY);
      return;
    }
    // Troca de partida: o event id resolvido é da partida anterior.
    if (lastMatchIdRef.current !== String(match.id)) {
      lastMatchIdRef.current = String(match.id);
      eventIdRef.current = null;
    }
    let cancelled = false;
    setState((s) => ({ ...s, status: 'loading' }));
    const load = async () => {
      let eventId = eventIdRef.current;
      if (!eventId) {
        eventId = await resolveSofascoreEventId(match);
        if (cancelled) return;
        eventIdRef.current = eventId;
        if (!eventId) {
          setState((s) => ({ ...s, eventId: null, status: 'unavailable' }));
          return;
        }
      }
      const detail = await fetchSofaDetail(eventId);
      if (cancelled) return;
      // Diagnóstico (console, sem poluir a UI): cada endpoint ok/falha.
      console.info('[sofascore] enriquecimento', {
        match: String(match.id),
        eventId,
        statistics: detail.stats !== null || detail.groups.length > 0 ? `ok (${detail.groups.length} grupos)` : 'falha',
        lineups: detail.lineups !== null ? 'ok' : 'falha',
        incidents: detail.incidents !== null ? `ok (${detail.incidents.length})` : 'falha',
        h2h: detail.h2h !== null ? `ok (${detail.h2h.length})` : 'falha',
      });
      setState({ ...detail, eventId, status: 'ready' });
    };
    void load();
    if (isFinished(match)) return undefined;
    const timer = window.setInterval(() => {
      void (async () => {
        const eventId = eventIdRef.current;
        if (!eventId || cancelled) return;
        const detail = await fetchSofaDetail(eventId);
        if (cancelled) return;
        setState((s) => ({ ...detail, eventId, status: s.status === 'ready' ? 'ready' : s.status }));
      })();
    }, 15000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match?.id]);

  return state;
}
