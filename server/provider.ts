// New Sports — camada de dados esportivos.
// Sofascore (3 bases, headers completos de navegador) com fallback ESPN.
// IDs: Sofascore fica nu ("12345678"); ESPN prefixado "espn-<id>".
// Testes reais de endpoint em 2026-12-08: ver server/ENDPOINTS_TESTADOS.md.
// Desta VM, www/api.sofascore.com dão 403 (challenge) e api.sofascore.app
// responde 200 com corpo vazio — o fallback ESPN é o que entrega dados hoje.
import type { Incident, LineupPlayer, Match, MatchLineups, MatchStats, MatchStatusType } from '../src/types';
import { getStoredIncidents } from './store.js';

export interface SportsDataProvider {
  live(): Promise<Match[]>;
  match(id: string): Promise<Match | null>;
  incidents(id: string): Promise<Incident[]>;
  calendar(date: string): Promise<Match[]>;
  statistics(id: string): Promise<MatchStats | null>;
  lineups(id: string): Promise<MatchLineups | null>;
}

export const SOFASCORE_BASES = [
  'https://api.sofascore.com/api/v1',
  'https://www.sofascore.com/api/v1',
  'https://api.sofascore.app/api/v1',
];

export const SOFASCORE_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
  Origin: 'https://www.sofascore.com',
  Referer: 'https://www.sofascore.com/',
};

const ESPN_HEADERS: Record<string, string> = { 'User-Agent': 'Mozilla/5.0' };
const ESPN_SCOREBOARD = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard';
// O scoreboard ESPN sem `limit` devolve NO MÁXIMO 100 eventos —
// medido 2026-12-08: 2026-12-05 e 2026-12-06 cravavam "100 jogos"
// enquanto `limit=200` devolve os 173 reais do dia. O teto era da
// fonte, não do nosso código — e a fonte aceita `limit`, então pedimos
// 500 (folga para o dia mais cheio) em TODAS as chamadas ao scoreboard.
export const ESPN_SCOREBOARD_LIMIT = 500;
const ESPN_SUMMARY = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/summary';

const TTL = { live: 8_000, match: 8_000, incidents: 8_000, calendar: 60_000 };
const LIVE_STATUSES = new Set(['inprogress', '1st_half', 'halftime', '2nd_half', 'extratime', 'penalties']);

const cache = new Map<string, { value: unknown; expires: number }>();

// Cache de nomes de liga (id -> nome, 24 h): nomes de liga são
// estáticos; o resolver (resolveLeagueNames) o alimenta.
const leagueNameCache = new Map<string, { name: string; expires: number }>();

async function cached<T>(key: string, ttl: number, loader: () => Promise<T>): Promise<T> {
  const old = cache.get(key);
  if (old && old.expires > Date.now()) return old.value as T;
  const value = await loader();
  cache.set(key, { value, expires: Date.now() + ttl });
  return value;
}

export function clearProviderCache(): void {
  cache.clear();
  leagueNameCache.clear();
}

class UpstreamError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function requestJson(
  url: string,
  timeout = 5_000,
  headers: Record<string, string> = SOFASCORE_HEADERS,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal, headers });
    if (!response.ok) throw new UpstreamError(response.status, `Upstream ${response.status} em ${url}`);
    const text = await response.text();
    if (!text.trim()) throw new UpstreamError(200, `Upstream vazio em ${url}`);
    return JSON.parse(text) as unknown;
  } finally {
    clearTimeout(timer);
  }
}

/** Tenta cada base Sofascore em ordem; retorna o primeiro JSON válido ou null. */
async function fetchSofascore(path: string, timeout = 5_000): Promise<unknown | null> {
  for (const base of SOFASCORE_BASES) {
    try {
      return await requestJson(`${base}${path}`, timeout);
    } catch (error) {
      console.warn('[provider] Sofascore indisponível:', base, (error as Error).message);
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Normalização de status (pt-BR). Sem minutos inventados: minute só vem do
// dado bruto (raw.minute); sem ele, fica undefined.
// ---------------------------------------------------------------------------
export function normalizeStatus(raw: unknown): {
  status: MatchStatusType;
  statusText: string;
  minute?: string;
} {
  const r = (raw ?? {}) as { type?: unknown; code?: unknown; description?: unknown; minute?: unknown };
  const type = String(r.type ?? '').toLowerCase();
  const code = r.code;
  const description = String(r.description ?? '');
  const minute =
    r.minute != null && String(r.minute) !== '' ? `${String(r.minute).replace(/'$/, '')}'` : undefined;

  if (
    type === 'inprogress' ||
    code === 6 ||
    code === 7 ||
    code === 31 ||
    code === 41 ||
    code === 50 ||
    /half|1st|2nd|extra|penalt/i.test(description)
  ) {
    if (code === 6 || /1st/i.test(description)) return { status: '1st_half', statusText: '1º tempo', minute };
    if (code === 31 || /half.?time|^HT$/i.test(description)) return { status: 'halftime', statusText: 'Intervalo', minute };
    if (code === 7 || /2nd/i.test(description)) return { status: '2nd_half', statusText: '2º tempo', minute };
    if (code === 41 || /extra/i.test(description)) return { status: 'extratime', statusText: 'Prorrogação', minute };
    if (code === 50 || /penalt/i.test(description)) return { status: 'penalties', statusText: 'Pênaltis', minute };
    return { status: 'inprogress', statusText: 'Ao vivo', minute };
  }
  if (type === 'finished' || code === 100 || /ended|\bFT\b/i.test(description)) {
    return { status: 'finished', statusText: 'Encerrado', minute };
  }
  if (type === 'notstarted' || code === 0 || /not started/i.test(description)) {
    return { status: 'notstarted', statusText: 'Não iniciado' };
  }
  if (type === 'postponed' || code === 60) return { status: 'postponed', statusText: 'Adiado' };
  if (type === 'canceled' || type === 'cancelled' || code === 70) {
    return { status: 'canceled', statusText: 'Cancelado' };
  }
  return { status: 'scheduled', statusText: description || 'Agendado' };
}

// ---------------------------------------------------------------------------
// Mapeamento Sofascore -> Match
// ---------------------------------------------------------------------------
export function fromSofascore(e: Record<string, unknown>): Match {
  const ev = e as {
    id?: unknown;
    status?: unknown;
    startTimestamp?: unknown;
    tournament?: { id?: unknown; name?: unknown; slug?: unknown; category?: { name?: unknown; country?: { name?: unknown } }; uniqueTournament?: { name?: unknown } };
    roundInfo?: { round?: unknown; name?: unknown };
    homeTeam?: { id?: unknown; name?: unknown; shortName?: unknown; country?: { name?: unknown } };
    awayTeam?: { id?: unknown; name?: unknown; shortName?: unknown; country?: { name?: unknown } };
    homeScore?: { current?: unknown; display?: unknown; period1?: unknown; period2?: unknown };
    awayScore?: { current?: unknown; display?: unknown; period1?: unknown; period2?: unknown };
    venue?: { name?: unknown; city?: { name?: unknown } };
    hasLineups?: unknown;
    hasStats?: unknown;
  };
  const norm = normalizeStatus(ev.status);
  const num = (v: unknown): number | undefined =>
    typeof v === 'number' && Number.isFinite(v) ? v : undefined;
  return {
    id: String(ev.id ?? ''),
    externalId: String(ev.id ?? ''),
    tournament: {
      id: String(ev.tournament?.id ?? ''),
      name:
        (ev.tournament?.name as string) ||
        (ev.tournament?.uniqueTournament?.name as string) ||
        'Futebol',
      slug: (ev.tournament?.slug as string) || undefined,
      categoryName: (ev.tournament?.category?.name as string) || undefined,
      country: (ev.tournament?.category?.country?.name as string) || undefined,
    },
    round:
      ev.roundInfo?.round != null
        ? `Rodada ${ev.roundInfo.round}`
        : ((ev.roundInfo?.name as string) || undefined),
    status: norm.status,
    statusText: norm.statusText,
    startTimestamp: Number(ev.startTimestamp || 0),
    minute: norm.minute,
    homeTeam: {
      id: String(ev.homeTeam?.id ?? ''),
      name: (ev.homeTeam?.name as string) || 'Mandante',
      shortName: (ev.homeTeam?.shortName as string) || undefined,
      country: (ev.homeTeam?.country?.name as string) || undefined,
      logo: ev.homeTeam?.id ? `https://api.sofascore.app/api/v1/team/${ev.homeTeam.id}/image` : undefined,
    },
    awayTeam: {
      id: String(ev.awayTeam?.id ?? ''),
      name: (ev.awayTeam?.name as string) || 'Visitante',
      shortName: (ev.awayTeam?.shortName as string) || undefined,
      country: (ev.awayTeam?.country?.name as string) || undefined,
      logo: ev.awayTeam?.id ? `https://api.sofascore.app/api/v1/team/${ev.awayTeam.id}/image` : undefined,
    },
    homeScore: {
      current: num(ev.homeScore?.current),
      display: num(ev.homeScore?.display),
      period1: num(ev.homeScore?.period1),
      period2: num(ev.homeScore?.period2),
    },
    awayScore: {
      current: num(ev.awayScore?.current),
      display: num(ev.awayScore?.display),
      period1: num(ev.awayScore?.period1),
      period2: num(ev.awayScore?.period2),
    },
    venue: ev.venue?.name
      ? `${ev.venue.name}${ev.venue.city?.name ? `, ${ev.venue.city.name}` : ''}`
      : undefined,
    hasLineups: Boolean(ev.hasLineups),
    hasStats: Boolean(ev.hasStats),
    incidents: [],
  };
}

function mapSofascoreIncident(i: Record<string, unknown>, index: number): Incident {
  const inc = i as {
    id?: unknown;
    incidentType?: unknown;
    incidentClass?: unknown;
    time?: unknown;
    addedTime?: unknown;
    isHome?: unknown;
    player?: { id?: unknown; name?: unknown; shortName?: unknown };
    assist1?: { id?: unknown; name?: unknown };
    playerIn?: { id?: unknown; name?: unknown };
    playerOut?: { id?: unknown; name?: unknown };
    homeScore?: unknown;
    awayScore?: unknown;
    reason?: unknown;
    text?: unknown;
  };
  const type: Incident['type'] =
    inc.incidentType === 'goal'
      ? 'goal'
      : inc.incidentType === 'card'
        ? inc.incidentClass === 'red'
          ? 'redCard'
          : inc.incidentClass === 'yellowRed'
            ? 'yellowRedCard'
            : 'yellowCard'
        : inc.incidentType === 'substitution'
          ? 'substitution'
          : inc.incidentType === 'period'
            ? 'period'
            : 'period';
  const name = (p: { name?: unknown } | undefined): { name: string } | undefined =>
    p?.name ? { name: String(p.name) } : undefined;
  return {
    id: String(inc.id ?? `${inc.time ?? 0}-${inc.incidentType ?? 'incident'}-${inc.isHome ? 'h' : 'a'}-${index}`),
    type,
    time: Number(inc.time || 0),
    addedTime: typeof inc.addedTime === 'number' ? inc.addedTime : undefined,
    isHome: Boolean(inc.isHome),
    player: name(inc.player),
    assist1: name(inc.assist1),
    playerIn: name(inc.playerIn),
    playerOut: name(inc.playerOut),
    homeScore: typeof inc.homeScore === 'number' ? inc.homeScore : undefined,
    awayScore: typeof inc.awayScore === 'number' ? inc.awayScore : undefined,
    reason: typeof inc.reason === 'string' ? inc.reason : undefined,
    text: typeof inc.text === 'string' ? inc.text : undefined,
  };
}

// ---------------------------------------------------------------------------
// Mapeamento ESPN -> Match (id prefixado "espn-")
// ---------------------------------------------------------------------------
/**
 * Logo do time ESPN. O scoreboard traz `team.logo` (string); o summary
 * traz `team.logos` (array de { href, rel }, sendo o `rel: ["full",
 * "default"]` a mesma URL do scoreboard). Último recurso: o padrão do CDN
 * ESPN é `.../teamlogos/soccer/500/<teamId>.png` — confirmado ao vivo em
 * 2026-12-08 (Viking id 510 -> .../510.png; Feyenoord id 142 -> .../142.png).
 */
function espnTeamLogo(
  team: { id?: unknown; logo?: unknown; logos?: Array<{ href?: unknown; rel?: unknown }> } | undefined,
): string | undefined {
  if (typeof team?.logo === 'string' && team.logo) return team.logo;
  const logos = Array.isArray(team?.logos) ? team.logos : [];
  const def = logos.find(
    (l) => Array.isArray(l.rel) && l.rel.includes('default') && typeof l.href === 'string' && l.href,
  );
  if (def?.href) return def.href as string;
  const first = logos.find((l) => typeof l.href === 'string' && l.href);
  if (first?.href) return first.href as string;
  const id = String(team?.id ?? '');
  return /^\d+$/.test(id) ? `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png` : undefined;
}

/**
 * Minuto ESPN a partir de `clock`: prefere o `displayValue` da fonte
 * ("13'", "90'+3'", "45'+1'") e cai para o piso de `value / 60` quando
 * ele falta. O displayValue é o rótulo que a própria ESPN exibe — e
 * casa com o minuto do Sofascore; o piso ficava 1' atrás (738s -> 12'
 * em vez de 13') e duplicava o gol no merge ESPN+Sofascore.
 */
export function parseEspnClock(clock: unknown): { time: number; addedTime?: number } {
  const c = (clock ?? {}) as { value?: unknown; displayValue?: unknown };
  const display = typeof c.displayValue === 'string' ? c.displayValue.trim() : '';
  const m = /^(\d+)'(?:\+(\d+)'?)?$/.exec(display);
  if (m) {
    const time = parseInt(m[1], 10);
    const added = m[2] !== undefined ? parseInt(m[2], 10) : undefined;
    return { time, ...(added !== undefined ? { addedTime: added } : {}) };
  }
  const value = typeof c.value === 'number' ? c.value : NaN;
  return { time: Number.isFinite(value) ? Math.floor(value / 60) : 0 };
}

/**
 * Slug da liga a partir dos links do evento no scoreboard (ex.:
 * `https://www.espn.com/soccer/team-stats/_/gameId/401915290/league/uefa.champions`
 * -> `uefa.champions`). É a única pista de liga por evento no
 * scoreboard `all` além do id no uid — e nem sempre existe (ligas
 * 650/670 do dia 2026-12-08 não trazem link com `/league/`).
 */
export function leagueSlugFromLinks(links: unknown): string | undefined {
  if (!Array.isArray(links)) return undefined;
  for (const link of links) {
    const href = (link as { href?: unknown })?.href;
    if (typeof href !== 'string') continue;
    const m = /\/league\/([a-z0-9.]+)/i.exec(href);
    if (m) return m[1].toLowerCase();
  }
  return undefined;
}

export function fromEspn(e: Record<string, unknown>): Match {
  const ev = e as {
    id?: unknown;
    date?: unknown;
    status?: { type?: { state?: unknown; completed?: unknown; detail?: unknown; shortDetail?: unknown; displayClock?: unknown; clock?: unknown } };
    competitions?: Array<{
      date?: unknown;
      league?: { id?: unknown; name?: unknown; slug?: unknown };
      competitors?: Array<{ homeAway?: unknown; score?: unknown; team?: { id?: unknown; displayName?: unknown; name?: unknown; abbreviation?: unknown; shortDisplayName?: unknown; logo?: unknown; logos?: Array<{ href?: unknown; rel?: unknown }> } }>;
      venue?: { fullName?: unknown; address?: { city?: unknown } };
      round?: unknown;
      details?: Array<{ id?: unknown; type?: { text?: unknown }; text?: unknown; clock?: { value?: unknown }; team?: { id?: unknown }; athletesInvolved?: Array<{ displayName?: unknown }>; participants?: Array<{ athlete?: { displayName?: unknown } }>; scoringPlay?: unknown }>;
    }>;
    league?: { id?: unknown; name?: unknown; abbreviation?: unknown };
  };
  const comp = ev.competitions?.[0] ?? {};
  const competitors = comp.competitors ?? [];
  const home = competitors.find((c) => c.homeAway === 'home') ?? competitors[0] ?? {};
  const away = competitors.find((c) => c.homeAway === 'away') ?? competitors[1] ?? {};
  const rawStatus = ev.status?.type ?? {};
  const state = String(rawStatus.state ?? '');
  const shortDetail = String(rawStatus.shortDetail ?? '');
  let status: MatchStatusType = 'notstarted';
  let statusText = shortDetail || 'Agendado';
  let minute: string | undefined;
  if (state === 'in') {
    status = 'inprogress';
    minute =
      typeof rawStatus.displayClock === 'string'
        ? rawStatus.displayClock
        : typeof rawStatus.clock === 'number'
          ? `${Math.floor(rawStatus.clock / 60)}'`
          : shortDetail || undefined;
    statusText = shortDetail || 'Ao vivo';
  } else if (state === 'post' || rawStatus.completed === true) {
    status = 'finished';
    statusText = 'Encerrado';
    minute = 'FIM';
  } else {
    status = 'notstarted';
    statusText = shortDetail || 'Agendado';
  }
  const scoreNum = (v: unknown): number | undefined =>
    v == null || v === '' ? undefined : Number(v);

  // O scoreboard `all` não traz o nome da liga; o id vem do uid
  // (ex: "s:600~l:775~e:401915290" -> liga 775). O nome real chega no
  // summary (match espn-*), que inclui header.league.name — ou, para
  // a lista, via resolveLeagueNames() (core API por slug, summary como
  // fallback). O slug da liga, quando existe, vive nos links do evento
  // (ex.: .../team-stats/_/gameId/401915290/league/uefa.champions) —
  // medido 2026-12-08: 11/13 ligas do dia o trazem; 650/670 não.
  const uidLeagueId = /l:(\d+)/.exec(String((ev as { uid?: unknown }).uid ?? ''))?.[1] ?? '';
  const leagueSlug = leagueSlugFromLinks((ev as { links?: unknown }).links);

  // Detalhes do scoreboard (lances-chave) quando disponíveis.
  // O summary não traz `type`/`athletesInvolved`: o artilheiro vem em
  // `participants[0].athlete.displayName` e o gol é detectado por
  // `scoringPlay`. Sem `id` no detalhe, o id é `espn-detail-<idx>-<clock>`.
  // Minuto: o `clock.displayValue` da ESPN ("13'", "90'+3'") é o rótulo
  // da própria fonte — e casa com o minuto do Sofascore (13', 19',
  // 25'...). O piso de `clock.value / 60` (738s -> 12) ficava 1' atrás
  // e criava duplicata no merge ESPN+Sofascore (12' x 13' do mesmo
  // gol). Sem displayValue, o piso continua sendo o fallback.
  const incidents: Incident[] = [];
  for (const [idx, det] of (comp.details ?? []).entries()) {
    const text = String(det.type?.text ?? det.text ?? '');
    const lower = text.toLowerCase();
    const isGoal = lower.includes('goal') || Boolean(det.scoringPlay);
    const isRed = lower.includes('red');
    const isYellow = lower.includes('yellow');
    const isSub = lower.includes('sub');
    const scorer = det.athletesInvolved?.[0]?.displayName ?? det.participants?.[0]?.athlete?.displayName;
    const clock = parseEspnClock(det.clock);
    incidents.push({
      id: `espn-detail-${det.id ?? `${idx}-${det.clock?.value ?? 0}`}`,
      type: isGoal ? 'goal' : isRed ? 'redCard' : isYellow ? 'yellowCard' : isSub ? 'substitution' : 'period',
      time: clock.time,
      ...(clock.addedTime !== undefined ? { addedTime: clock.addedTime } : {}),
      isHome: String(det.team?.id ?? '') === String(home.team?.id ?? ''),
      player: scorer ? { name: String(scorer) } : undefined,
      text,
    });
  }

  return {
    id: `espn-${ev.id}`,
    externalId: `espn-${ev.id}`,
    tournament: {
      id: String(comp.league?.id ?? ev.league?.id ?? uidLeagueId ?? ''),
      name: (comp.league?.name as string) || (ev.league?.name as string) || 'Futebol',
      slug: (comp.league?.slug as string) || leagueSlug || undefined,
      country: (ev.league?.abbreviation as string) || undefined,
    },
    round: comp.round != null ? `Rodada ${comp.round}` : undefined,
    status,
    statusText,
    startTimestamp: Math.floor(
      new Date(String(ev.date ?? comp.date ?? Date.now())).getTime() / 1000,
    ),
    minute,
    homeTeam: {
      id: String(home.team?.id ?? ''),
      name: (home.team?.displayName as string) || (home.team?.name as string) || 'Mandante',
      shortName: (home.team?.abbreviation as string) || (home.team?.shortDisplayName as string) || undefined,
      logo: espnTeamLogo(home.team),
    },
    awayTeam: {
      id: String(away.team?.id ?? ''),
      name: (away.team?.displayName as string) || (away.team?.name as string) || 'Visitante',
      shortName: (away.team?.abbreviation as string) || (away.team?.shortDisplayName as string) || undefined,
      logo: espnTeamLogo(away.team),
    },
    homeScore: { current: scoreNum(home.score) },
    awayScore: { current: scoreNum(away.score) },
    incidents,
    venue: comp.venue?.fullName
      ? `${comp.venue.fullName}${comp.venue.address?.city ? `, ${comp.venue.address.city}` : ''}`
      : undefined,
  };
}

// ---------------------------------------------------------------------------
// Estatísticas / escalações Sofascore — parse defensivo, sem dados inventados.
// Se o formato não confere, retorna null (a rota responde null).
// ---------------------------------------------------------------------------
function parseStatValue(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const n = parseFloat(v.replace('%', '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export function parseSofascoreStatistics(data: unknown): MatchStats | null {
  const d = data as { statistics?: Array<{ groups?: Array<{ statisticsItems?: Array<{ name?: unknown; home?: unknown; away?: unknown }> }> }> };
  const groups = d?.statistics?.[0]?.groups;
  if (!Array.isArray(groups) || groups.length === 0) return null;
  const stats: MatchStats = {
    possession: [0, 0],
    shotsTotal: [0, 0],
    shotsOnTarget: [0, 0],
    corners: [0, 0],
    fouls: [0, 0],
    yellowCards: [0, 0],
    redCards: [0, 0],
    bigChances: [0, 0],
    passes: [0, 0],
    passAccuracy: [0, 0],
  };
  let seen = 0;
  for (const group of groups) {
    for (const item of group.statisticsItems ?? []) {
      const name = String(item.name ?? '').toLowerCase();
      const pair: [number, number] = [parseStatValue(item.home), parseStatValue(item.away)];
      if (name.includes('possession')) { stats.possession = pair; seen += 1; }
      else if (name.includes('total shots')) { stats.shotsTotal = pair; seen += 1; }
      else if (name.includes('shots on target')) { stats.shotsOnTarget = pair; seen += 1; }
      else if (name.includes('corner')) { stats.corners = pair; seen += 1; }
      else if (name.includes('fouls')) { stats.fouls = pair; seen += 1; }
      else if (name.includes('yellow card')) { stats.yellowCards = pair; seen += 1; }
      else if (name.includes('red card')) { stats.redCards = pair; seen += 1; }
      else if (name.includes('big chance')) { stats.bigChances = pair; seen += 1; }
      // §3.1 da investigação: o item se chama "Passes" (não "Total
      // passes" — mantido como alias).
      else if (name === 'passes' || name === 'total passes' || name.includes('total passes')) { stats.passes = pair; seen += 1; }
      // §3.1: "Accurate passes" vem como "83" (sem %) — aceita número
      // puro; parseStatValue já remove o '%' quando ele existe.
      else if (name.includes('accurate passes')) {
        stats.passAccuracy = pair; seen += 1;
      }
    }
  }
  return seen > 0 ? stats : null;
}

export function parseSofascoreLineups(data: unknown): MatchLineups | null {
  const d = data as {
    home?: { formation?: unknown; players?: Array<{ player?: { id?: unknown; name?: unknown; shortName?: unknown; position?: unknown }; jerseyNumber?: unknown; substitute?: unknown }> };
    away?: { formation?: unknown; players?: Array<{ player?: { id?: unknown; name?: unknown; shortName?: unknown; position?: unknown }; jerseyNumber?: unknown; substitute?: unknown }> };
  };
  if (!Array.isArray(d?.home?.players) || !Array.isArray(d?.away?.players)) return null;
  const pos = (p: unknown): 'G' | 'D' | 'M' | 'A' => {
    const v = String(p ?? '').toUpperCase();
    if (v === 'G') return 'G';
    if (v === 'D') return 'D';
    if (v === 'M') return 'M';
    return 'A'; // Sofascore usa 'F' (forward) -> 'A' (atacante)
  };
  const mapSide = (side: NonNullable<typeof d.home>): MatchLineups['home'] => {
    const starting = [];
    const bench = [];
    for (const entry of side.players ?? []) {
      // §3.1 da investigação: o número está em `shirtNumber` (number);
      // `jerseyNumber` é string ("1") — lê shirtNumber primeiro e só
      // depois jerseyNumber (número ou string convertida).
      const numRaw = (entry as { shirtNumber?: unknown }).shirtNumber ?? entry.jerseyNumber;
      const num = typeof numRaw === 'number' ? numRaw : parseInt(String(numRaw ?? ''), 10);
      const pl = {
        id: String(entry.player?.id ?? ''),
        name: String(entry.player?.name ?? 'Jogador'),
        number: Number.isFinite(num) ? num : 0,
        position: pos(entry.player?.position),
      };
      if (entry.substitute === true) bench.push(pl);
      else starting.push(pl);
    }
    return { formation: String(side.formation ?? ''), starting, bench };
  };
  return { home: mapSide(d.home), away: mapSide(d.away) };
}

// ---------------------------------------------------------------------------
// Estatísticas / escalações ESPN (summary) — parse defensivo, sem inventar.
// O summary traz `boxscore` (lista ou { teams }) e `rosters` (lista).
// Formato real medido em 2026-12-08 (ver
// server/SOFASCORE_INVESTIGACAO_2026-12-08.md §4): boxscore com
// possessionPct/totalShots/shotsOnTarget/wonCorners/foulsCommitted/
// yellowCards/redCards/totalPasses/passPct (fração 0–1, ex.: 0.9 = 90%),
// e rosters com starter/jersey/name/position (ex.: "CD-L", "SUB")/
// formationPlace. As fixtures em server/fixtures/ são esse formato
// recortado (team como string, name direto, position como string); o
// summary completo traz team/athlete como objetos — ambos são aceitos.
// ---------------------------------------------------------------------------

/** Campos obrigatórios: sem qualquer um deles, o stats vira null (nunca 0 inventado). */
const ESPN_REQUIRED_STATS = [
  'possessionPct',
  'totalShots',
  'shotsOnTarget',
  'wonCorners',
  'foulsCommitted',
  'yellowCards',
  'redCards',
  'totalPasses',
  'passPct',
] as const;

function espnStatNumber(item: { displayValue?: unknown; value?: unknown }): number | undefined {
  const raw = item.displayValue ?? item.value;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const n = parseFloat(raw.replace('%', '').replace(',', '.'));
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

/**
 * Stats do summary ESPN. Regra honesta: só serve quando o jogo está ao
 * vivo ou encerrado (state 'in'/'post'; 'pre' = agendado, sem dado real)
 * E possessionPct está presente nos dois lados — sem ele, os 4 itens do
 * agendado são agregados da temporada, não stats da partida. A ESPN não
 * tem "big chances": o campo fica ausente no MatchStats (nunca [0, 0]).
 */
export function parseEspnStatistics(summary: unknown): MatchStats | null {
  const s = summary as {
    state?: unknown;
    boxscore?: Array<{ homeAway?: unknown; statistics?: Array<{ name?: unknown; displayValue?: unknown; value?: unknown }> }> | { teams?: Array<{ homeAway?: unknown; statistics?: Array<{ name?: unknown; displayValue?: unknown; value?: unknown }> }> };
  };
  const state = String(s?.state ?? '').toLowerCase();
  if (state === 'pre') return null;
  const boxscore = Array.isArray(s?.boxscore) ? s.boxscore : s?.boxscore?.teams;
  if (!Array.isArray(boxscore)) return null;
  const bySide = new Map<string, Map<string, number>>();
  for (const entry of boxscore) {
    const side = String(entry?.homeAway ?? '').toLowerCase();
    if (side !== 'home' && side !== 'away') continue;
    const map = new Map<string, number>();
    for (const item of entry.statistics ?? []) {
      const name = String(item?.name ?? '');
      const value = espnStatNumber(item as { displayValue?: unknown; value?: unknown });
      if (name && value !== undefined) map.set(name, value);
    }
    bySide.set(side, map);
  }
  const home = bySide.get('home');
  const away = bySide.get('away');
  if (!home || !away) return null;
  // possessionPct é o marcador de "stats reais da partida": sem ele nos
  // dois lados, não há o que servir.
  for (const name of ESPN_REQUIRED_STATS) {
    if (!home.has(name) || !away.has(name)) return null;
  }
  const pair = (name: (typeof ESPN_REQUIRED_STATS)[number]): [number, number] => [
    home.get(name) as number,
    away.get(name) as number,
  ];
  // passPct vem como fração (0.9 = 90%); possessionPct já vem em %.
  const pct = (name: (typeof ESPN_REQUIRED_STATS)[number]): [number, number] => {
    const [h, a] = pair(name);
    const conv = (v: number): number => (v >= 0 && v <= 1 ? Math.round(v * 1000) / 10 : v);
    return [conv(h), conv(a)];
  };
  return {
    possession: pair('possessionPct'),
    shotsTotal: pair('totalShots'),
    shotsOnTarget: pair('shotsOnTarget'),
    corners: pair('wonCorners'),
    fouls: pair('foulsCommitted'),
    yellowCards: pair('yellowCards'),
    redCards: pair('redCards'),
    // Sem bigChances na ESPN: campo ausente, o frontend omite a linha.
    passes: pair('totalPasses'),
    passAccuracy: pct('passPct'),
  };
}

/** Mapeia a abreviação de posição ESPN (ex.: "CD-L", "RM", "SUB") para G/D/M/A. */
export function mapEspnPosition(raw: unknown): LineupPlayer['position'] {
  const v = String(raw ?? '').toUpperCase().trim();
  if (v === 'G' || v === 'GK') return 'G';
  if (v === 'SUB') return 'SUB';
  const base = v.replace(/-[LR]$/, ''); // "CD-L" -> "CD"
  if (['D', 'CD', 'CB', 'LB', 'RB', 'LWB', 'RWB', 'WB'].includes(base)) return 'D';
  if (['F', 'FW', 'LF', 'RF', 'LW', 'RW', 'ST', 'CF'].includes(base)) return 'A';
  return 'M'; // M, CM, CDM, CAM, LM, RM, DM, AM, MF e desconhecidos (mesmo fallback do normalizador do frontend)
}

export function parseEspnLineups(summary: unknown): MatchLineups | null {
  const s = summary as {
    rosters?: Array<{
      homeAway?: unknown;
      roster?: Array<{
        starter?: unknown;
        jersey?: unknown;
        name?: unknown;
        athlete?: { id?: unknown; fullName?: unknown; displayName?: unknown };
        position?: unknown;
        formationPlace?: unknown;
      }>;
    }>;
  };
  const rosters = s?.rosters;
  if (!Array.isArray(rosters)) return null;
  const mapSide = (homeAway: 'home' | 'away'): MatchLineups['home'] | null => {
    const entry = rosters.find((r) => String(r?.homeAway ?? '').toLowerCase() === homeAway);
    const roster = entry?.roster;
    if (!Array.isArray(roster)) return null;
    const starting: LineupPlayer[] = [];
    const bench: LineupPlayer[] = [];
    const places = new Map<LineupPlayer, number>();
    for (const [idx, p] of roster.entries()) {
      const name = String(p?.athlete?.fullName ?? p?.athlete?.displayName ?? p?.name ?? '').trim();
      if (!name) continue;
      const jerseyNum = typeof p?.jersey === 'number' ? p.jersey : parseInt(String(p?.jersey ?? ''), 10);
      const positionRaw =
        p?.position && typeof p.position === 'object'
          ? (p.position as { abbreviation?: unknown }).abbreviation
          : p?.position;
      const placeRaw = p?.formationPlace;
      const placeNum = typeof placeRaw === 'number' ? placeRaw : parseInt(String(placeRaw ?? ''), 10);
      const player: LineupPlayer = {
        id: String(p?.athlete?.id ?? `espn-${homeAway}-${idx}`),
        name,
        number: Number.isFinite(jerseyNum) ? jerseyNum : 0,
        position: mapEspnPosition(positionRaw),
        // formationPlace + abreviação crua seguem adiante: o campo de
        // escalações posiciona por eles (§5.5 da especificação). O id
        // do atleta também segue — é o que alimenta a foto ESPN
        // (headshots) no frontend; ids sintéticos `espn-<lado>-<idx>`
        // (fixture recortado, sem athlete) nunca viram URL de foto.
        ...(Number.isFinite(placeNum) ? { formationPlace: placeNum } : {}),
        ...(typeof positionRaw === 'string' && positionRaw.trim()
          ? { positionAbbr: positionRaw.trim().toUpperCase() }
          : {}),
      };
      places.set(player, Number.isFinite(placeNum) ? placeNum : 99);
      if (p?.starter === true) starting.push(player);
      else bench.push(player);
    }
    // Só serve escalação com 11 titulares: menos que isso é elenco
    // incompleto (ou jogo agendado sem escalação anunciada) — null.
    if (starting.length !== 11) return null;
    // Titulares na ordem do campo (formationPlace 1–11).
    starting.sort((a, b) => (places.get(a) ?? 99) - (places.get(b) ?? 99));
    return { formation: '', starting, bench };
  };
  const home = mapSide('home');
  const away = mapSide('away');
  if (!home || !away) return null;
  return { home, away };
}

/**
 * Substituições do summary ESPN — a fonte que o `details` NÃO traz.
 * O `details` do summary/scoreboard só lista gols; as substituições
 * vivem nos `rosters`: cada jogador tem `subbedIn`/`subbedOut` e um
 * `plays[]` com `{ clock.displayValue, substitution: true }`, e o
 * substituído traz `subbedOutFor.athlete` (quem entrou). Verificado no
 * summary real de espn-401915290 (2026-12-08): 9 substituições
 * (Viking 71', 77', 90'+3 x2; Feyenoord 26', 66', 79' x3) — sem isso
 * a página dizia "Nenhuma substituição registrada" e um reserva que
 * entrou (ex.: Diarra, 79') continuava listado no banco.
 *
 * Emite UM incidente por substituição, a partir do lado de quem SAIU
 * (o espelho `subbedIn` é o mesmo lance); sem `subbedOutFor`, casa
 * com o reserva que entrou no mesmo minuto e lado. Sem `plays` com
 * minuto (fixture recortado), não há o que emitir — [] honesto.
 * O id `espn-sub-<id-quem-entrou>-<minuto>` é estável entre polls.
 */
export function parseEspnSubstitutions(summary: unknown): Incident[] {
  const s = summary as {
    rosters?: Array<{
      homeAway?: unknown;
      roster?: Array<{
        starter?: unknown;
        athlete?: { id?: unknown; fullName?: unknown; displayName?: unknown };
        subbedIn?: unknown;
        subbedOut?: unknown;
        subbedOutFor?: { athlete?: { id?: unknown; displayName?: unknown } };
        plays?: Array<{ clock?: { displayValue?: unknown }; substitution?: unknown }>;
      }>;
    }>;
  };
  const rosters = s?.rosters;
  if (!Array.isArray(rosters)) return [];
  const out: Incident[] = [];
  for (const entry of rosters) {
    const isHome = String(entry?.homeAway ?? '').toLowerCase() === 'home';
    const roster = entry?.roster;
    if (!Array.isArray(roster)) continue;
    // Reserva que entrou no minuto X, por lado — fallback quando o
    // `subbedOutFor` do substituído falta. Só vale quando há UM único
    // reserva entrando naquele minuto (com 2+ no mesmo minuto, ex.:
    // tripla aos 79', o pareamento por minuto seria adivinhação).
    const enteredByMinute = new Map<string, Array<{ id?: string; name: string }>>();
    for (const p of roster) {
      if (p?.subbedIn !== true) continue;
      const play = (p.plays ?? []).find((pl) => pl?.substitution === true);
      if (!play) continue;
      const clock = parseEspnClock(play.clock);
      const name = String(p?.athlete?.fullName ?? p?.athlete?.displayName ?? '').trim();
      if (!name) continue;
      const key = `${clock.time}+${clock.addedTime ?? 0}`;
      const list = enteredByMinute.get(key) ?? [];
      list.push({ id: p?.athlete?.id != null ? String(p.athlete.id) : undefined, name });
      enteredByMinute.set(key, list);
    }
    for (const p of roster) {
      if (p?.subbedOut !== true) continue;
      const play = (p.plays ?? []).find((pl) => pl?.substitution === true);
      if (!play) continue;
      const clock = parseEspnClock(play.clock);
      const outAthlete = p?.athlete ?? {};
      const outName = String(outAthlete.fullName ?? outAthlete.displayName ?? '').trim();
      if (!outName) continue;
      const inAthlete = p?.subbedOutFor?.athlete;
      const inName = String(inAthlete?.displayName ?? '').trim();
      const candidates = enteredByMinute.get(`${clock.time}+${clock.addedTime ?? 0}`) ?? [];
      const fallback = candidates.length === 1 ? candidates[0] : undefined;
      const playerIn = inName
        ? { ...(inAthlete?.id != null ? { id: String(inAthlete.id) } : {}), name: inName }
        : fallback;
      if (!playerIn) continue;
      out.push({
        id: `espn-sub-${playerIn.id ?? playerIn.name}-${clock.time}`,
        type: 'substitution',
        time: clock.time,
        ...(clock.addedTime !== undefined ? { addedTime: clock.addedTime } : {}),
        isHome,
        playerIn,
        playerOut: {
          ...(outAthlete.id != null ? { id: String(outAthlete.id) } : {}),
          name: outName,
        },
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------
/**
 * Dedup de incidentes: o mesmo lance é descartado quando repete o `id` OU
 * quando repete (minuto, tipo, lado, jogador). O segundo critério cobre o
 * mesmo lance chegando com ids diferentes de duas fontes (ex.: detalhe do
 * scoreboard vs. do summary, ou objeto do jogo vs. linha persistida em
 * match_events). Dois lances distintos no mesmo minuto, para jogadores
 * diferentes, não são fundidos.
 *
 * A chave usa o jogador que ENTRA na substituição (`playerIn`, ou o
 * `player` da linha persistida — o `registerIncident` grava o nome de
 * quem entrou na coluna `player`): sem ele, 3 substituições do mesmo
 * time no mesmo minuto (ex.: Feyenoord 79' — van Persie, Diarra e
 * Zechiël) colapsavam numa só, porque a chave era só minuto+tipo+lado.
 */
export function dedupeIncidents(incidents: Incident[]): Incident[] {
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const out: Incident[] = [];
  for (const inc of incidents) {
    const id = String(inc.id ?? '');
    const who = inc.player?.name ?? inc.playerIn?.name ?? '';
    const key = `${inc.time}|${inc.type}|${inc.isHome ? 'h' : 'a'}|${who}`;
    if ((id !== '' && seenIds.has(id)) || seenKeys.has(key)) continue;
    if (id !== '') seenIds.add(id);
    seenKeys.add(key);
    out.push(inc);
  }
  return out;
}

/**
 * Reconciliação gol x placar — a invariante do detalhe: nunca exibir
 * um gol que não some no placar.
 *
 * Causa real (espn-401915290, 2026-12-08): a ESPN listou por alguns
 * minutos um 6º detalhe de gol (Diarra, 90'), depois corrigiu o summary
 * (5 gols, 3x2 — igual ao Sofascore, FT 3-2, sem gol do Diarra; o
 * Sofascore só tem um `varDecision` 90+6' dele, sem incidente de gol).
 * O polling já tinha gravado o gol transitório em `match_events`
 * (`espn-detail-5-5400`) e o merge o servia para sempre — 6 gols
 * listados contra um placar de 3x2.
 *
 * Regra de precedência: a fonte AO VIVO (o summary atual) manda; o
 * placar é a autoridade do total. Gols acima do placar do lado são
 * descartados — primeiro os que só existem no histórico persistido
 * (não estão na fonte atual), do mais recente para o mais antigo; se
 * a própria fonte trouxer mais gols que o placar, cortam-se os mais
 * recentes dela também. Sem placar conhecido, nada é cortado.
 */
export function reconcileGoalsWithScore(
  incidents: Incident[],
  homeScore: number | undefined,
  awayScore: number | undefined,
  sourceIds: Set<string>,
): Incident[] {
  if (homeScore === undefined || awayScore === undefined) return incidents;
  const cap = { home: homeScore, away: awayScore };
  const count = { home: 0, away: 0 };
  for (const inc of incidents) {
    if (inc.type !== 'goal') continue;
    count[inc.isHome ? 'home' : 'away'] += 1;
  }
  if (count.home <= cap.home && count.away <= cap.away) return incidents;
  const drop = new Set<Incident>();
  for (const side of ['home', 'away'] as const) {
    let over = count[side] - cap[side];
    if (over <= 0) continue;
    const goals = incidents
      .filter((i) => i.type === 'goal' && (i.isHome ? 'home' : 'away') === side)
      .sort((a, b) => b.time - a.time || (b.addedTime ?? 0) - (a.addedTime ?? 0));
    // Primeiro os que só existem no histórico (fora da fonte atual).
    for (const g of goals) {
      if (over <= 0) break;
      if (!sourceIds.has(String(g.id ?? ''))) {
        drop.add(g);
        over -= 1;
      }
    }
    // Se a própria fonte excede o placar, cortam-se os mais recentes.
    for (const g of goals) {
      if (over <= 0) break;
      if (!drop.has(g)) {
        drop.add(g);
        over -= 1;
      }
    }
  }
  return incidents.filter((i) => !drop.has(i));
}

/** Mescla incidentes do objeto do jogo com os persistidos, sem duplicar. */
export function mergeMatchIncidents(fromMatch: Incident[], stored: Incident[]): Incident[] {
  return dedupeIncidents([...fromMatch, ...stored]);
}

export const isEspnId = (id: string): boolean => id.startsWith('espn-');
export const isSofascoreId = (id: string): boolean => /^\d{1,20}$/.test(id);

/**
 * Summary ESPN cru, com cache curto (TTL.match). É a MESMA resposta que
 * match(espn-*) já busca — match(), statistics() e lineups() compartilham
 * este fetch: um detalhe aberto faz 1 chamada ao summary, não 3.
 */
async function fetchEspnSummary(espnId: string): Promise<Record<string, unknown>> {
  return cached(`summary:${espnId}`, TTL.match, async () => {
    return (await requestJson(
      `${ESPN_SUMMARY}?event=${encodeURIComponent(espnId)}`,
      8_000,
      ESPN_HEADERS,
    )) as Record<string, unknown>;
  });
}

// ---------------------------------------------------------------------------
// Nomes de liga no caminho do scoreboard (item 1 — "Todos" com um único
// grupo "FUTEBOL"). Evidência medida 2026-12-08 no payload real do
// scoreboard `all` (fixture server/fixtures/espn-scoreboard-20261208.json):
// - o array `leagues` do topo é `[{ calendar: [] }]` — inútil;
// - `competitions[0].league` NÃO existe por evento; só o `uid` traz o id
//   (`s:600~l:775~e:401915290` -> liga 775) e, em 11/13 ligas do dia, os
//   links trazem o slug (`.../league/uefa.champions`);
// - o nome real vive em DUAS fontes verificadas: a core API ESPN por slug
//   (`sports.core.api.espn.com/v2/sports/soccer/leagues/<slug>` -> { id,
//   name }; verificado: uefa.champions -> 775 / "UEFA Champions League",
//   col.1 -> 650 / "Colombian Primera A", per.1 -> 670 / "Peruvian Liga 1")
//   e o summary (`header.league.name`; verificado para a liga 650).
// Estratégia: 1 fetch por liga DESCONHECIDA (nunca por jogo), com cache
// de 24 h em memória — nomes de liga são estáticos. Sem slug, o fallback
// é o summary de UM jogo da liga (mesmo host do scoreboard, então
// funciona onde o scoreboard funciona). Se tudo falhar, o nome vira
// `Liga <id>` (o identificador real, nunca um nome inventado) — os
// grupos continuam separados por liga, nunca colapsam num "Futebol" só.
// ---------------------------------------------------------------------------
const ESPN_CORE_LEAGUES = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues';
const LEAGUE_NAME_TTL = 24 * 60 * 60 * 1000;

/** Nome de liga já resolvido (cache de 24 h); usado por testes e pelo resolver. */
export function cachedLeagueName(leagueId: string): string | undefined {
  const hit = leagueNameCache.get(String(leagueId));
  if (hit && hit.expires > Date.now()) return hit.name;
  return undefined;
}

export function clearLeagueNameCache(): void {
  leagueNameCache.clear();
}

/**
 * Preenche `tournament.name` real nos jogos ESPN da lista (mutação in
 * place). Jogos sem id de liga, com nome real já presente (summary,
 * Sofascore) ou sem id `espn-` não são tocados: ids Sofascore são outro
 * namespace e não resolvem na API ESPN.
 */
export async function resolveLeagueNames(matches: Match[]): Promise<void> {
  const byLeague = new Map<string, { slug?: string; sampleEventId?: string }>();
  for (const m of matches) {
    if (typeof m.id !== 'string' || !m.id.startsWith('espn-')) continue;
    const id = String(m.tournament?.id ?? '').trim();
    if (!id) continue;
    if (m.tournament?.name && m.tournament.name !== 'Futebol') continue;
    const entry = byLeague.get(id) ?? {};
    if (!entry.slug && typeof m.tournament?.slug === 'string' && m.tournament.slug) entry.slug = m.tournament.slug;
    if (!entry.sampleEventId) entry.sampleEventId = m.id.slice('espn-'.length);
    byLeague.set(id, entry);
  }
  if (byLeague.size === 0) return;

  const apply = (leagueId: string, name: string) => {
    for (const m of matches) {
      if (typeof m.id === 'string' && m.id.startsWith('espn-') && String(m.tournament?.id ?? '') === leagueId) {
        m.tournament.name = name;
      }
    }
  };

  await Promise.all(
    [...byLeague.entries()].map(async ([leagueId, info]) => {
      const hit = cachedLeagueName(leagueId);
      if (hit) {
        apply(leagueId, hit);
        return;
      }
      let name: string | undefined;
      // 1) Core API por slug (resposta ~1 KB, com id + nome).
      if (info.slug) {
        try {
          const data = (await requestJson(`${ESPN_CORE_LEAGUES}/${encodeURIComponent(info.slug)}`, 5_000, ESPN_HEADERS)) as {
            id?: unknown;
            name?: unknown;
          };
          if (typeof data?.name === 'string' && data.name.trim()) name = data.name.trim();
        } catch (error) {
          console.warn('[provider] nome da liga indisponível (core API):', leagueId, (error as Error).message);
        }
      }
      // 2) Summary de um jogo da liga (header.league.name).
      if (!name && info.sampleEventId) {
        try {
          const summary = await fetchEspnSummary(info.sampleEventId);
          const leagueName = (summary?.header as { league?: { name?: unknown } } | undefined)?.league?.name;
          if (typeof leagueName === 'string' && leagueName.trim()) name = leagueName.trim();
        } catch (error) {
          console.warn('[provider] nome da liga indisponível (summary):', leagueId, (error as Error).message);
        }
      }
      if (name) {
        leagueNameCache.set(leagueId, { name, expires: Date.now() + LEAGUE_NAME_TTL });
        apply(leagueId, name);
      } else {
        // Último recurso honesto: o id real, nunca um nome inventado.
        apply(leagueId, `Liga ${leagueId}`);
      }
    }),
  );
}

export class SofascoreProvider implements SportsDataProvider {
  async live(): Promise<Match[]> {
    return cached('live', TTL.live, async () => {
      const data = await fetchSofascore('/sport/football/events/live', 5_000);
      const events = (data as { events?: unknown } | null)?.events;
      if (Array.isArray(events) && events.length > 0) {
        return (events as Record<string, unknown>[]).map(fromSofascore);
      }
      // Fallback ESPN (scoreboard geral, só partidas ao vivo).
      // Se o ESPN falhar, PROPAGA o erro em vez de devolver []: lista
      // vazia seria cacheada (8 s) e servida como "nenhum jogo ao vivo",
      // e a rota /api/live devolveria 200 vazio. Quem chama trata a
      // falha mantendo o último dado bom (ver src/lib/live.ts).
      const espn = (await requestJson(`${ESPN_SCOREBOARD}?limit=${ESPN_SCOREBOARD_LIMIT}`, 8_000, ESPN_HEADERS)) as { events?: unknown };
      const list = Array.isArray(espn?.events) ? (espn.events as Record<string, unknown>[]) : [];
      const matches = list.map(fromEspn).filter((m) => LIVE_STATUSES.has(m.status));
      // Nomes de liga reais no caminho do scoreboard (item 1): sem
      // isso, todos os jogos caem no fallback 'Futebol' e viram um
      // único grupo.
      await resolveLeagueNames(matches);
      return matches;
    });
  }

  async match(id: string): Promise<Match | null> {
    if (!isSofascoreId(id) && !isEspnId(id)) return null;
    return cached(`match:${id}`, TTL.match, async () => {
      if (isEspnId(id)) {
        const espnId = id.slice('espn-'.length);
        try {
          const data = await fetchEspnSummary(espnId);
          const header = data?.header as
            | { id?: unknown; competitions?: unknown[]; league?: unknown }
            | undefined;
          if (header?.competitions?.[0]) {
            const comp = header.competitions[0] as Record<string, unknown>;
            return fromEspn({
              id: espnId,
              competitions: header.competitions,
              status: comp.status,
              date: comp.date,
              league: header.league,
            });
          }
        } catch (error) {
          console.warn('[provider] ESPN summary indisponível:', (error as Error).message);
        }
        // match() usa o live só como busca de reserva: se o ao vivo
        // estiver indisponível, devolve null (404) em vez de estourar.
        const live = await this.live().catch(() => [] as Match[]);
        return live.find((m) => m.id === id) ?? null;
      }
      const data = await fetchSofascore(`/event/${encodeURIComponent(id)}`, 5_000);
      const event = (data as { event?: Record<string, unknown> } | null)?.event;
      if (event) return fromSofascore(event);
      const live = await this.live().catch(() => [] as Match[]);
      return live.find((m) => m.id === id) ?? null;
    });
  }

  async incidents(id: string): Promise<Incident[]> {
    if (isEspnId(id)) {
      return cached(`incidents:${id}`, TTL.incidents, async () => {
        // ESPN não tem endpoint de incidentes: os lances já vêm no objeto
        // do jogo (details do scoreboard/summary) + as substituições dos
        // rosters do summary. O endpoint devolve esses + os persistidos
        // em match_events (priming do polling), sem duplicar e
        // reconciliados com o placar (um gol transitório da fonte, já
        // corrigido por ela, não sobrevive no histórico — ver
        // reconcileGoalsWithScore). Se o Supabase falhar, os do objeto
        // ainda voltam — o endpoint nunca fica vazio por causa do banco.
        const match = await this.match(id).catch(() => null);
        const fromMatch = match?.incidents ?? [];
        let fromRosters: Incident[] = [];
        try {
          const summary = await fetchEspnSummary(id.slice('espn-'.length));
          fromRosters = parseEspnSubstitutions(summary);
        } catch (error) {
          console.warn('[provider] substituições ESPN indisponíveis:', (error as Error).message);
        }
        const sourceIds = new Set([...fromMatch, ...fromRosters].map((i) => String(i.id ?? '')));
        let stored: Incident[] = [];
        try {
          stored = await getStoredIncidents(id, match?.homeTeam?.name);
        } catch (error) {
          console.warn('[provider] match_events indisponível:', (error as Error).message);
        }
        const merged = mergeMatchIncidents([...fromMatch, ...fromRosters], stored);
        return reconcileGoalsWithScore(
          merged,
          match?.homeScore?.current,
          match?.awayScore?.current,
          sourceIds,
        );
      });
    }
    if (!isSofascoreId(id)) return [];
    return cached(`incidents:${id}`, TTL.incidents, async () => {
      const data = await fetchSofascore(`/event/${encodeURIComponent(id)}/incidents`, 5_000);
      const list = (data as { incidents?: unknown } | null)?.incidents;
      if (!Array.isArray(list)) return [];
      return (list as Record<string, unknown>[]).map((i, n) => mapSofascoreIncident(i, n));
    });
  }

  async calendar(date: string): Promise<Match[]> {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
      throw new Error('Data inválida; use AAAA-MM-DD');
    }
    return cached(`calendar:${date}`, TTL.calendar, async () => {
      const url = `${ESPN_SCOREBOARD}?dates=${date.replaceAll('-', '')}&limit=${ESPN_SCOREBOARD_LIMIT}`;
      // Se o ESPN falhar, PROPAGA o erro em vez de devolver []: lista
      // vazia seria cacheada (60 s) e a rota devolveria 200 vazio — a
      // página mostraria "0 jogos" em todos os dias sem nenhum erro
      // visível. Lista vazia só é devolvida (e cacheada) quando o ESPN
      // responde 200 com zero eventos, que é dado real.
      const data = (await requestJson(url, 8_000, ESPN_HEADERS)) as { events?: unknown };
      const matches = (Array.isArray(data?.events) ? (data.events as Record<string, unknown>[]) : []).map(fromEspn);
      // Nomes de liga reais no caminho do scoreboard (item 1): sem
      // isso, todos os jogos caem no fallback 'Futebol' e viram um
      // único grupo.
      await resolveLeagueNames(matches);
      return matches;
    });
  }

  async statistics(id: string): Promise<MatchStats | null> {
    if (isEspnId(id)) {
      // Stats do summary ESPN (mesmo fetch do match(), cache compartilhado).
      // Se o summary falhar ou não tiver dado real, propaga/retorna null —
      // a rota responde null, nunca 500 e nunca número inventado.
      return cached(`statistics:${id}`, TTL.match, async () => {
        const summary = await fetchEspnSummary(id.slice('espn-'.length));
        return parseEspnStatistics(summary);
      });
    }
    if (!isSofascoreId(id)) return null;
    return cached(`statistics:${id}`, TTL.match, async () => {
      const data = await fetchSofascore(`/event/${encodeURIComponent(id)}/statistics`, 5_000);
      if (!data) return null;
      return parseSofascoreStatistics(data);
    });
  }

  async lineups(id: string): Promise<MatchLineups | null> {
    if (isEspnId(id)) {
      return cached(`lineups:${id}`, TTL.match, async () => {
        const summary = await fetchEspnSummary(id.slice('espn-'.length));
        return parseEspnLineups(summary);
      });
    }
    if (!isSofascoreId(id)) return null;
    return cached(`lineups:${id}`, TTL.match, async () => {
      const data = await fetchSofascore(`/event/${encodeURIComponent(id)}/lineups`, 5_000);
      if (!data) return null;
      return parseSofascoreLineups(data);
    });
  }
}

export const sportsProvider = new SofascoreProvider();
