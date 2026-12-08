// New Sports — camada de dados esportivos.
// Sofascore (3 bases, headers completos de navegador) com fallback ESPN.
// IDs: Sofascore fica nu ("12345678"); ESPN prefixado "espn-<id>".
// Testes reais de endpoint em 2026-12-08: ver server/ENDPOINTS_TESTADOS.md.
// Desta VM, www/api.sofascore.com dão 403 (challenge) e api.sofascore.app
// responde 200 com corpo vazio — o fallback ESPN é o que entrega dados hoje.
import type { Incident, Match, MatchLineups, MatchStats, MatchStatusType } from '../src/types';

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
const ESPN_SUMMARY = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/summary';

const TTL = { live: 8_000, match: 8_000, incidents: 8_000, calendar: 60_000 };
const LIVE_STATUSES = new Set(['inprogress', '1st_half', 'halftime', '2nd_half', 'extratime', 'penalties']);

const cache = new Map<string, { value: unknown; expires: number }>();

async function cached<T>(key: string, ttl: number, loader: () => Promise<T>): Promise<T> {
  const old = cache.get(key);
  if (old && old.expires > Date.now()) return old.value as T;
  const value = await loader();
  cache.set(key, { value, expires: Date.now() + ttl });
  return value;
}

export function clearProviderCache(): void {
  cache.clear();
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
export function fromEspn(e: Record<string, unknown>): Match {
  const ev = e as {
    id?: unknown;
    date?: unknown;
    status?: { type?: { state?: unknown; completed?: unknown; detail?: unknown; shortDetail?: unknown; displayClock?: unknown; clock?: unknown } };
    competitions?: Array<{
      date?: unknown;
      league?: { id?: unknown; name?: unknown; slug?: unknown };
      competitors?: Array<{ homeAway?: unknown; score?: unknown; team?: { id?: unknown; displayName?: unknown; name?: unknown; abbreviation?: unknown; shortDisplayName?: unknown; logo?: unknown } }>;
      venue?: { fullName?: unknown; address?: { city?: unknown } };
      round?: unknown;
      details?: Array<{ id?: unknown; type?: { text?: unknown }; text?: unknown; clock?: { value?: unknown }; team?: { id?: unknown }; athletesInvolved?: Array<{ displayName?: unknown }>; scoringPlay?: unknown }>;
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
  // summary (match espn-*), que inclui header.league.name.
  const uidLeagueId = /l:(\d+)/.exec(String((ev as { uid?: unknown }).uid ?? ''))?.[1] ?? '';

  // Detalhes do scoreboard (lances-chave) quando disponíveis.
  const incidents: Incident[] = [];
  for (const [idx, det] of (comp.details ?? []).entries()) {
    const text = String(det.type?.text ?? det.text ?? '');
    const lower = text.toLowerCase();
    const isGoal = lower.includes('goal') || Boolean(det.scoringPlay);
    const isRed = lower.includes('red');
    const isYellow = lower.includes('yellow');
    const isSub = lower.includes('sub');
    incidents.push({
      id: `espn-detail-${det.id ?? `${idx}-${det.clock?.value ?? 0}`}`,
      type: isGoal ? 'goal' : isRed ? 'redCard' : isYellow ? 'yellowCard' : isSub ? 'substitution' : 'period',
      time: typeof det.clock?.value === 'number' ? Math.floor(det.clock.value / 60) : 0,
      isHome: String(det.team?.id ?? '') === String(home.team?.id ?? ''),
      player: det.athletesInvolved?.[0]?.displayName
        ? { name: String(det.athletesInvolved[0].displayName) }
        : undefined,
      text,
    });
  }

  return {
    id: `espn-${ev.id}`,
    externalId: `espn-${ev.id}`,
    tournament: {
      id: String(comp.league?.id ?? ev.league?.id ?? uidLeagueId ?? ''),
      name: (comp.league?.name as string) || (ev.league?.name as string) || 'Futebol',
      slug: (comp.league?.slug as string) || undefined,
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
      logo: (home.team?.logo as string) || undefined,
    },
    awayTeam: {
      id: String(away.team?.id ?? ''),
      name: (away.team?.displayName as string) || (away.team?.name as string) || 'Visitante',
      shortName: (away.team?.abbreviation as string) || (away.team?.shortDisplayName as string) || undefined,
      logo: (away.team?.logo as string) || undefined,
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
      else if (name === 'total passes' || name.includes('total passes')) { stats.passes = pair; seen += 1; }
      else if (name.includes('accurate passes') && typeof item.home === 'string' && item.home.includes('%')) {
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
      const pl = {
        id: String(entry.player?.id ?? ''),
        name: String(entry.player?.name ?? 'Jogador'),
        number: typeof entry.jerseyNumber === 'number' ? entry.jerseyNumber : 0,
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
// Provider
// ---------------------------------------------------------------------------
export const isEspnId = (id: string): boolean => id.startsWith('espn-');
export const isSofascoreId = (id: string): boolean => /^\d{1,20}$/.test(id);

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
      const espn = (await requestJson(ESPN_SCOREBOARD, 8_000, ESPN_HEADERS)) as { events?: unknown };
      const list = Array.isArray(espn?.events) ? (espn.events as Record<string, unknown>[]) : [];
      return list.map(fromEspn).filter((m) => LIVE_STATUSES.has(m.status));
    });
  }

  async match(id: string): Promise<Match | null> {
    if (!isSofascoreId(id) && !isEspnId(id)) return null;
    return cached(`match:${id}`, TTL.match, async () => {
      if (isEspnId(id)) {
        const espnId = id.slice('espn-'.length);
        try {
          const data = (await requestJson(
            `${ESPN_SUMMARY}?event=${encodeURIComponent(espnId)}`,
            8_000,
            ESPN_HEADERS,
          )) as { header?: { id?: unknown; competitions?: unknown[]; league?: unknown } };
          const header = data?.header;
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
    if (isEspnId(id)) return [];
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
      const url = `${ESPN_SCOREBOARD}?dates=${date.replaceAll('-', '')}`;
      // Se o ESPN falhar, PROPAGA o erro em vez de devolver []: lista
      // vazia seria cacheada (60 s) e a rota devolveria 200 vazio — a
      // página mostraria "0 jogos" em todos os dias sem nenhum erro
      // visível. Lista vazia só é devolvida (e cacheada) quando o ESPN
      // responde 200 com zero eventos, que é dado real.
      const data = (await requestJson(url, 8_000, ESPN_HEADERS)) as { events?: unknown };
      return (Array.isArray(data?.events) ? (data.events as Record<string, unknown>[]) : []).map(fromEspn);
    });
  }

  async statistics(id: string): Promise<MatchStats | null> {
    if (!isSofascoreId(id)) return null;
    return cached(`statistics:${id}`, TTL.match, async () => {
      const data = await fetchSofascore(`/event/${encodeURIComponent(id)}/statistics`, 5_000);
      if (!data) return null;
      return parseSofascoreStatistics(data);
    });
  }

  async lineups(id: string): Promise<MatchLineups | null> {
    if (!isSofascoreId(id)) return null;
    return cached(`lineups:${id}`, TTL.match, async () => {
      const data = await fetchSofascore(`/event/${encodeURIComponent(id)}/lineups`, 5_000);
      if (!data) return null;
      return parseSofascoreLineups(data);
    });
  }
}

export const sportsProvider = new SofascoreProvider();
