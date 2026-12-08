import type {
  AppNotification,
  Article,
  Incident,
  LineupPlayer,
  Match,
  MatchLineups,
  MatchStats,
  QuickNote,
} from '../types';
import { deriveFormation } from './match';

export const ADMIN_TOKEN_KEY = 'ns-admin-token';

export function getAdminToken(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string | null): void {
  try {
    if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    else sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    /* armazenamento indisponível: segue sem persistir */
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/**
 * Converte qualquer valor em mensagem legível; nunca devolve "[object Object]".
 * Objetos com `message` string (ex.: corpo de erro da Vercel
 * `{ error: { code: 'NOT_FOUND', message: '...' } }`) rendem a mensagem
 * aninhada; objetos sem mensagem legível rendem o fallback.
 */
function toSafeMessage(value: unknown, fallback: string): string {
  if (typeof value === 'string') {
    const text = value.trim();
    return text !== '' && text !== '[object Object]' ? text : fallback;
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (obj.message !== undefined) return toSafeMessage(obj.message, fallback);
    return fallback;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
}

/**
 * Mensagem de erro sempre string e legível, para qualquer valor lançado:
 * Error/ApiError (inclusive com message já corrompida), string, objeto com
 * `message`/`error`, ou qualquer outro valor (fallback legível).
 */
export function errorMessage(err: unknown, fallback = 'Não foi possível carregar os dados. Tente novamente.'): string {
  if (err instanceof Error) return toSafeMessage(err.message, fallback);
  if (typeof err === 'string') return toSafeMessage(err, fallback);
  if (err && typeof err === 'object') {
    const obj = err as Record<string, unknown>;
    if (obj.message !== undefined) return toSafeMessage(obj.message, fallback);
    if (obj.error !== undefined) return toSafeMessage(obj.error, fallback);
    return fallback;
  }
  return fallback;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: { accept: 'application/json', ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
  }
  if (!response.ok) {
    let message = `Falha ao carregar dados (${response.status}).`;
    try {
      const body = (await response.json()) as { error?: unknown; message?: unknown };
      // body.error pode ser string OU objeto (ex.: Vercel 404 NOT_FOUND);
      // toSafeMessage garante que a mensagem final é sempre string legível.
      message = toSafeMessage(body?.error ?? body?.message, message);
    } catch {
      /* corpo de erro não-JSON (ex.: página HTML 404 da Vercel): mantém a mensagem padrão */
    }
    throw new ApiError(response.status, message);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function getJson<T>(path: string): Promise<T> {
  return request<T>(path);
}

/** Extrai um array de respostas que podem vir como lista direta ou embrulhada. */
export function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as T[];
    if (Array.isArray(obj.items)) return obj.items as T[];
    if (Array.isArray(obj.matches)) return obj.matches as T[];
    if (Array.isArray(obj.articles)) return obj.articles as T[];
    if (Array.isArray(obj.notes)) return obj.notes as T[];
  }
  return [];
}

function authHeaders(): Record<string, string> {
  const token = getAdminToken();
  return {
    'content-type': 'application/json',
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  };
}

async function postJson<T>(path: string, body: unknown, admin = false): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    headers: admin ? authHeaders() : { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function deleteJson(path: string, admin = false): Promise<void> {
  await request(path, { method: 'DELETE', headers: admin ? authHeaders() : undefined });
}

/* ---------------- normalizadores (o backend normaliza, mas toleramos variações) ---------------- */

function normalizeIncident(raw: Record<string, unknown>): Incident {
  const typeRaw = String(raw.type ?? raw.incidentType ?? 'period');
  let type: Incident['type'] = 'period';
  if (typeRaw === 'goal') type = 'goal';
  else if (typeRaw === 'card') {
    const cls = String(raw.incidentClass ?? raw.cardColor ?? '').toLowerCase();
    type = cls.includes('red') ? (cls.includes('yellow') ? 'yellowRedCard' : 'redCard') : 'yellowCard';
  } else if (typeRaw === 'yellowCard' || typeRaw === 'redCard' || typeRaw === 'yellowRedCard') {
    type = typeRaw as Incident['type'];
  } else if (typeRaw === 'substitution' || typeRaw === 'sub') type = 'substitution';
  else if (typeRaw === 'var') type = 'var';
  else if (typeRaw === 'penaltyMissed' || typeRaw === 'penalty_missed') type = 'penaltyMissed';

  const playerName = typeof raw.playerName === 'string' ? raw.playerName : undefined;
  const player = (raw.player as Incident['player'] | undefined) ?? (playerName ? { name: playerName } : undefined);
  return {
    id: (raw.id as number | string) ?? `${raw.time ?? 0}-${typeRaw}`,
    type,
    time: Number(raw.time ?? raw.minute ?? 0),
    addedTime: raw.addedTime ? Number(raw.addedTime) : undefined,
    isHome: Boolean(raw.isHome ?? raw.isHomeTeam),
    player,
    assist1: raw.assist1 as Incident['assist1'] | undefined,
    playerIn: raw.playerIn as Incident['playerIn'] | undefined,
    playerOut: raw.playerOut as Incident['playerOut'] | undefined,
    homeScore: raw.homeScore !== undefined ? Number(raw.homeScore) : undefined,
    awayScore: raw.awayScore !== undefined ? Number(raw.awayScore) : undefined,
    reason: typeof raw.reason === 'string' ? raw.reason : undefined,
    text: typeof raw.text === 'string' ? raw.text : undefined,
  };
}

function normalizeStats(raw: unknown): MatchStats | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  // Formato do contrato (tuplas)
  if (Array.isArray(obj.possession)) {
    return obj as unknown as MatchStats;
  }
  // Formato Sofascore: [{ groupName, statisticsItems: [{ name, home, away }] }]
  const groups = Array.isArray(obj.statistics) ? (obj.statistics as Array<Record<string, unknown>>) : null;
  const items: Record<string, [number, number]> = {};
  if (groups) {
    for (const g of groups) {
      const list = Array.isArray(g.statisticsItems) ? (g.statisticsItems as Array<Record<string, unknown>>) : [];
      for (const it of list) {
        const name = String(it.name ?? '');
        const home = Number(it.home ?? 0);
        const away = Number(it.away ?? 0);
        items[name] = [home, away];
      }
    }
  } else {
    // Formato plano: { possession: { home, away }, ... }
    for (const [key, val] of Object.entries(obj)) {
      if (val && typeof val === 'object' && 'home' in (val as object)) {
        const v = val as { home?: number; away?: number };
        items[key] = [Number(v.home ?? 0), Number(v.away ?? 0)];
      }
    }
  }
  const pick = (...names: string[]): [number, number] => {
    for (const n of names) if (items[n]) return items[n];
    return [0, 0];
  };
  if (Object.keys(items).length === 0) return null;
  const stats: MatchStats = {
    possession: pick('Ball possession', 'Possession', 'possession'),
    shotsTotal: pick('Total shots', 'Shots', 'shotsTotal'),
    shotsOnTarget: pick('Shots on target', 'shotsOnTarget'),
    corners: pick('Corner kicks', 'Corners', 'corners'),
    fouls: pick('Fouls', 'fouls'),
    yellowCards: pick('Yellow cards', 'yellowCards'),
    redCards: pick('Red cards', 'redCards'),
    passes: pick('Passes', 'Total passes', 'passes'),
    passAccuracy: pick('Accurate passes', 'Pass accuracy', 'passAccuracy'),
  };
  // "Grandes chances" só existe quando a fonte trouxe o dado: sem ele,
  // o campo fica ausente e o StatsDonut omite a linha (nunca 0 inventado).
  if (items['Big chances'] || items['bigChances']) {
    stats.bigChances = pick('Big chances', 'bigChances');
  }
  return stats;
}

function normalizeLineupPlayer(raw: Record<string, unknown>): LineupPlayer {
  // Abreviações ESPN (CD-L, LB, RM, LF, SUB...) e Sofascore (G/D/M/F):
  // 'SUB' é preservado — é o banco cuja posição a fonte não informa.
  const posRaw = String(raw.position ?? 'M').toUpperCase().replace(/-[LR]$/, '');
  const position: LineupPlayer['position'] =
    posRaw === 'G' || posRaw === 'GK'
      ? 'G'
      : posRaw === 'SUB'
        ? 'SUB'
        : ['D', 'CD', 'CB', 'LB', 'RB', 'LWB', 'RWB', 'WB'].includes(posRaw)
          ? 'D'
          : ['F', 'FW', 'LF', 'RF', 'LW', 'RW', 'ST', 'CF', 'A'].includes(posRaw)
            ? 'A'
            : 'M';
  const player = (raw.player ?? raw) as Record<string, unknown>;
  const placeRaw = raw.formationPlace ?? player.formationPlace;
  const placeNum = typeof placeRaw === 'number' ? placeRaw : parseInt(String(placeRaw ?? ''), 10);
  const abbrRaw = raw.positionAbbr ?? player.positionAbbr ?? raw.position;
  return {
    id: (player.id as number | string) ?? (raw.id as number | string) ?? Math.random().toString(36).slice(2),
    name: String(player.name ?? raw.name ?? 'Jogador'),
    number: Number(player.jerseyNumber ?? player.shirtNumber ?? raw.jerseyNumber ?? raw.number ?? 0),
    position,
    rating: player.rating !== undefined ? Number(player.rating) : undefined,
    captain: Boolean(player.captain ?? raw.captain),
    // formationPlace + abreviação crua seguem adiante para o campo de
    // escalações (§5.5); sem eles, o campo cai para o fallback de lista.
    ...(Number.isFinite(placeNum) ? { formationPlace: placeNum } : {}),
    ...(typeof abbrRaw === 'string' && abbrRaw.trim() ? { positionAbbr: abbrRaw.trim().toUpperCase() } : {}),
  };
}

function normalizeSide(raw: unknown): MatchLineups['home'] {
  const empty: MatchLineups['home'] = { formation: '', starting: [], bench: [] };
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Record<string, unknown>;
  const players = Array.isArray(obj.players) ? (obj.players as Array<Record<string, unknown>>) : [];
  const starting: LineupPlayer[] = [];
  const bench: LineupPlayer[] = [];
  for (const p of players) {
    const sub = Boolean(p.substitute ?? p.isSubstitute);
    (sub ? bench : starting).push(normalizeLineupPlayer(p));
  }
  const side: MatchLineups['home'] = {
    formation: String(obj.formation ?? ''),
    starting: starting.length ? starting : (Array.isArray(obj.starting) ? (obj.starting as Array<Record<string, unknown>>).map(normalizeLineupPlayer) : []),
    bench: bench.length ? bench : (Array.isArray(obj.bench) ? (obj.bench as Array<Record<string, unknown>>).map(normalizeLineupPlayer) : []),
    coach: typeof obj.coach === 'string' ? obj.coach : (obj.coach as { name?: string } | undefined)?.name,
  };
  // A ESPN não dá a string "4-3-3": a formação é derivada da contagem
  // D/M/F dos titulares (§5.5.1) — nunca inventada. Com formação da
  // fonte (Sofascore), ela vence; sem ela, a derivada; sem fechar a
  // contagem, o selo some.
  if (!side.formation) side.formation = deriveFormation(side.starting);
  return side;
}

function normalizeLineups(raw: unknown): MatchLineups | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const home = normalizeSide(obj.home);
  const away = normalizeSide(obj.away);
  if (!home.starting.length && !away.starting.length) return null;
  return { home, away };
}

/* ---------------- endpoints ---------------- */

export async function getHealth(): Promise<unknown> {
  return getJson('/api/health');
}

export async function getLiveMatches(): Promise<Match[]> {
  return asArray<Match>(await getJson('/api/live'));
}

export async function getCalendar(date: string): Promise<Match[]> {
  return asArray<Match>(await getJson(`/api/calendar?date=${encodeURIComponent(date)}`));
}

export async function getMatch(id: string | number): Promise<Match> {
  return getJson<Match>(`/api/match/${encodeURIComponent(String(id))}`);
}

export async function getMatchIncidents(id: string | number): Promise<Incident[]> {
  const raw = await getJson(`/api/match/${encodeURIComponent(String(id))}/incidents`);
  return asArray<Record<string, unknown>>(raw).map(normalizeIncident);
}

export async function getMatchStatistics(id: string | number): Promise<MatchStats | null> {
  try {
    return normalizeStats(await getJson(`/api/match/${encodeURIComponent(String(id))}/statistics`));
  } catch {
    return null;
  }
}

export async function getMatchLineups(id: string | number): Promise<MatchLineups | null> {
  try {
    return normalizeLineups(await getJson(`/api/match/${encodeURIComponent(String(id))}/lineups`));
  } catch {
    return null;
  }
}

export interface ArticleFilters {
  category?: string;
  tag?: string;
  search?: string;
}

export async function getArticles(filters: ArticleFilters = {}): Promise<Article[]> {
  const params = new URLSearchParams();
  if (filters.category) params.set('category', filters.category);
  if (filters.tag) params.set('tag', filters.tag);
  if (filters.search) params.set('search', filters.search);
  const query = params.toString();
  return asArray<Article>(await getJson(`/api/articles${query ? `?${query}` : ''}`));
}

export async function getArticle(slug: string): Promise<Article> {
  return getJson<Article>(`/api/articles/${encodeURIComponent(slug)}`);
}

export interface ArticleInput {
  title: string;
  subtitle?: string;
  content: string;
  coverImage?: string;
  author: { name: string; role?: string; avatar?: string };
  category: Article['category'];
  tags: string[];
  featured?: boolean;
}

export async function createArticle(input: ArticleInput): Promise<Article> {
  return postJson<Article>('/api/articles', input, true);
}

export async function deleteArticle(id: string): Promise<void> {
  await deleteJson(`/api/articles/${encodeURIComponent(id)}`, true);
}

export async function getNotes(): Promise<QuickNote[]> {
  return asArray<QuickNote>(await getJson('/api/notes'));
}

export interface NoteInput {
  text: string;
  category: QuickNote['category'];
  imageUrl?: string;
  authorName?: string;
}

export async function createNote(input: NoteInput): Promise<QuickNote> {
  return postJson<QuickNote>('/api/notes', input, true);
}

export async function deleteNote(id: string): Promise<void> {
  await deleteJson(`/api/notes/${encodeURIComponent(id)}`, true);
}

export async function getNotifications(): Promise<AppNotification[]> {
  return asArray<AppNotification>(await getJson('/api/notifications'));
}

/* ---------------- web push ---------------- */

export async function getVapidPublicKey(): Promise<string | null> {
  try {
    const raw = await getJson<unknown>('/api/push/vapid-public-key');
    if (typeof raw === 'string') return raw;
    if (raw && typeof raw === 'object') {
      const obj = raw as Record<string, unknown>;
      if (typeof obj.publicKey === 'string') return obj.publicKey;
      if (typeof obj.vapidPublicKey === 'string') return obj.vapidPublicKey;
      if (typeof obj.key === 'string') return obj.key;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Salva a subscription no backend. Com login, envia o access token do
 * Supabase no Authorization para o servidor validar e vincular a
 * inscrição ao user_id; sem login, a inscrição fica anônima.
 */
export async function subscribePush(
  subscription: PushSubscription,
  prefs: Record<string, boolean>,
  accessToken?: string | null,
): Promise<void> {
  await request('/api/push/subscribe', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify({ subscription: subscription.toJSON(), prefs }),
  });
}

export async function unsubscribePush(endpoint: string): Promise<void> {
  await postJson('/api/push/unsubscribe', { endpoint });
}

export async function followPushMatch(endpoint: string, matchId: string | number): Promise<void> {
  await postJson('/api/push/follow', { endpoint, matchId: String(matchId) });
}

export async function followPushTeam(endpoint: string, teamName: string): Promise<void> {
  await postJson('/api/push/follow-team', { endpoint, teamName });
}

/* ---------------- teste de push (contrato com o worker de push) ---------------- */

export interface TestPushResult {
  sent: number;
}

/**
 * POST /api/push/test — contrato: Authorization Bearer com o access
 * token do Supabase (ou o token de admin, no padrão já usado pelo
 * admin); resposta { sent: number } ou { error: string }. 404 = o
 * endpoint ainda não existe no servidor (outro worker implementa).
 */
export async function sendTestPush(accessToken?: string): Promise<TestPushResult> {
  const token = accessToken ?? getAdminToken();
  let result: TestPushResult;
  try {
    result = await request<TestPushResult>('/api/push/test', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({}),
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      throw new ApiError(404, 'O envio de teste ainda não está disponível no servidor.');
    }
    throw err;
  }
  const maybeError = (result as unknown as { error?: unknown }).error;
  if (typeof maybeError === 'string') {
    throw new ApiError(400, maybeError);
  }
  if (!result || typeof result.sent !== 'number') {
    throw new ApiError(0, 'Resposta inesperada do servidor de teste.');
  }
  return result;
}
