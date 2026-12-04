import type { Match } from '../src/types';

export interface SportsDataProvider {
  live(): Promise<Match[]>;
  match(id: string): Promise<Match | null>;
  incidents(id: string): Promise<Match['incidents']>;
  calendar(date: string): Promise<Match[]>;
}

const CACHE = new Map<string, { value: unknown; expires: number }>();
const TTL = { live: 8_000, match: 8_000, incidents: 8_000, calendar: 60_000 };
const liveStatus = new Set(['inprogress', '1st_half', '2nd_half', 'halftime', 'extratime', 'penalties']);

async function requestJson(url: string, timeout = 5_000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { accept: 'application/json', 'user-agent': 'NewSports/1.0 (+sports portal)' } });
    if (!response.ok) throw new Error(`Upstream returned ${response.status}`);
    return await response.json();
  } finally { clearTimeout(timer); }
}

async function cached<T>(key: string, ttl: number, loader: () => Promise<T>): Promise<T> {
  const old = CACHE.get(key);
  if (old && old.expires > Date.now()) return old.value as T;
  const value = await loader();
  CACHE.set(key, { value, expires: Date.now() + ttl });
  return value;
}

function statusOf(raw: any) {
  const type = String(raw?.type || '').toLowerCase();
  const description = String(raw?.description || '');
  if (type === 'finished' || raw?.completed) return { status: 'finished', text: 'Encerrado' };
  if (type === 'canceled' || type === 'cancelled') return { status: 'canceled', text: 'Cancelado' };
  if (type === 'postponed') return { status: 'postponed', text: 'Adiado' };
  if (type === 'inprogress' || type === 'in_progress' || type === 'in') {
    if (/half.?time|interval/i.test(description)) return { status: 'halftime', text: 'Intervalo' };
    if (/1st|first/i.test(description)) return { status: '1st_half', text: '1º tempo' };
    if (/2nd|second/i.test(description)) return { status: '2nd_half', text: '2º tempo' };
    if (/extra/i.test(description)) return { status: 'extratime', text: 'Prorrogação' };
    if (/penalt/i.test(description)) return { status: 'penalties', text: 'Pênaltis' };
    return { status: 'inprogress', text: 'Ao vivo' };
  }
  return { status: 'notstarted', text: description || 'Agendado' };
}

function fromSofascore(e: any): Match {
  const s = statusOf(e.status);
  return {
    id: String(e.id), externalId: String(e.id), status: s.status as Match['status'], statusText: s.text,
    startTimestamp: Number(e.startTimestamp || 0), minute: e.status?.minute ? `${e.status.minute}'` : undefined,
    tournament: { id: String(e.tournament?.id ?? ''), name: e.tournament?.name || e.tournament?.uniqueTournament?.name || 'Futebol', country: e.tournament?.category?.name },
    homeTeam: { id: String(e.homeTeam?.id ?? ''), name: e.homeTeam?.name || 'Mandante', shortName: e.homeTeam?.shortName, logo: e.homeTeam?.id ? `https://api.sofascore.app/api/v1/team/${e.homeTeam.id}/image` : undefined },
    awayTeam: { id: String(e.awayTeam?.id ?? ''), name: e.awayTeam?.name || 'Visitante', shortName: e.awayTeam?.shortName, logo: e.awayTeam?.id ? `https://api.sofascore.app/api/v1/team/${e.awayTeam.id}/image` : undefined },
    homeScore: { current: e.homeScore?.current ?? null }, awayScore: { current: e.awayScore?.current ?? null },
    incidents: [], venue: e.venue?.name,
  };
}

function fromEspn(e: any): Match {
  const competition = e.competitions?.[0] || {};
  const competitors = competition.competitors || [];
  const home = competitors.find((c: any) => c.homeAway === 'home') || competitors[0] || {};
  const away = competitors.find((c: any) => c.homeAway === 'away') || competitors[1] || {};
  const rawStatus = e.status?.type || {};
  const s = statusOf({ type: rawStatus.state === 'in' ? 'inprogress' : rawStatus.state === 'post' ? 'finished' : 'notstarted', description: rawStatus.detail, completed: rawStatus.completed });
  return {
    id: String(e.id), externalId: String(e.id), status: s.status as Match['status'], statusText: s.text,
    startTimestamp: Math.floor(new Date(e.date || competition.date || Date.now()).getTime() / 1000), minute: rawStatus.shortDetail || undefined,
    tournament: { id: String(competition.league?.id || e.league?.id || ''), name: competition.league?.name || e.league?.name || 'Futebol', country: e.league?.abbreviation },
    homeTeam: { id: String(home.team?.id || ''), name: home.team?.displayName || home.team?.name || 'Mandante', shortName: home.team?.abbreviation, logo: home.team?.logo },
    awayTeam: { id: String(away.team?.id || ''), name: away.team?.displayName || away.team?.name || 'Visitante', shortName: away.team?.abbreviation, logo: away.team?.logo },
    homeScore: { current: home.score === undefined ? null : Number(home.score) }, awayScore: { current: away.score === undefined ? null : Number(away.score) },
    incidents: [], venue: competition.venue?.fullName,
  };
}

export class SofascoreProvider implements SportsDataProvider {
  async live(): Promise<Match[]> {
    return cached('live', TTL.live, async () => {
      try {
        const data = await requestJson('https://www.sofascore.com/api/v1/sport/football/events/live');
        if (Array.isArray(data?.events)) return data.events.map(fromSofascore);
      } catch (error) { console.warn('[provider] Sofascore live unavailable:', (error as Error).message); }
      try {
        const data = await requestJson('https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard');
        return (Array.isArray(data?.events) ? data.events : []).map(fromEspn).filter((m: Match) => liveStatus.has(m.status));
      } catch (error) { console.warn('[provider] live fallback unavailable:', (error as Error).message); return []; }
    });
  }

  async match(id: string): Promise<Match | null> {
    if (!/^\d{1,20}$/.test(id)) return null;
    return cached(`match:${id}`, TTL.match, async () => {
      try { const data = await requestJson(`https://www.sofascore.com/api/v1/event/${encodeURIComponent(id)}`); if (data?.event) return fromSofascore(data.event); } catch (error) { console.warn('[provider] match lookup:', (error as Error).message); }
      const live = await this.live();
      return live.find((m) => m.id === id) || null;
    });
  }

  async incidents(id: string): Promise<Match['incidents']> {
    if (!/^\d{1,20}$/.test(id)) return [];
    return cached(`incidents:${id}`, TTL.incidents, async () => {
      try {
        const data = await requestJson(`https://www.sofascore.com/api/v1/event/${encodeURIComponent(id)}/incidents`);
        if (!Array.isArray(data?.incidents)) return [];
        return data.incidents.map((i: any, n: number) => ({
          id: String(i.id ?? `${i.time}-${i.incidentType}-${i.isHome}-${n}`),
          type: i.incidentType === 'goal' ? 'goal' : i.incidentType === 'card' ? (i.incidentClass === 'red' ? 'redCard' : i.incidentClass === 'yellowRed' ? 'yellowRedCard' : 'yellowCard') : i.incidentType === 'substitution' ? 'substitution' : 'period',
          time: Number(i.time || 0), addedTime: i.addedTime, isHome: Boolean(i.isHome),
          player: i.player?.name ? { name: i.player.name } : undefined, playerIn: i.playerIn?.name ? { name: i.playerIn.name } : undefined,
          playerOut: i.playerOut?.name ? { name: i.playerOut.name } : undefined, text: i.text || i.reason || '',
        }));
      } catch (error) { console.warn('[provider] incidents unavailable:', (error as Error).message); return []; }
    });
  }

  async calendar(date: string): Promise<Match[]> {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) throw new Error('Data inválida; use AAAA-MM-DD');
    return cached(`calendar:${date}`, TTL.calendar, async () => {
      // This endpoint was tested and returned 200 with a broad soccer event set. Never use scheduled-events/{date}.
      const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${date.replaceAll('-', '')}`;
      try { const data = await requestJson(url, 8_000); return (Array.isArray(data?.events) ? data.events : []).map(fromEspn); }
      catch (error) { console.warn('[provider] calendar unavailable:', (error as Error).message); return []; }
    });
  }
}

export const sportsProvider = new SofascoreProvider();
