import type { Incident, Match } from '../src/types';

export type MatchSnapshot = Pick<Match, 'status' | 'homeScore' | 'awayScore'>;
export type MatchChange =
  | { type: 'goal'; side: 'home' | 'away'; home: number; away: number }
  | { type: 'status'; from: string; to: string };

const LIVE_STATUSES = new Set(['inprogress', '1st_half', 'halftime', '2nd_half', 'extratime', 'penalties']);
const TERMINAL_STATUSES = new Set(['finished', 'canceled', 'postponed']);

export class MatchDeduplicator {
  private snapshots = new Map<string, MatchSnapshot>();
  private incidentKeys = new Set<string>();

  compareSnapshot(id: string, next: MatchSnapshot): MatchChange[] {
    const previous = this.snapshots.get(id);
    this.snapshots.set(id, structuredClone(next));
    if (!previous) return [];

    const changes: MatchChange[] = [];
    const homeBefore = previous.homeScore.current ?? 0;
    const awayBefore = previous.awayScore.current ?? 0;
    const homeAfter = next.homeScore.current ?? 0;
    const awayAfter = next.awayScore.current ?? 0;

    if (homeAfter > homeBefore) changes.push({ type: 'goal', side: 'home', home: homeAfter, away: awayAfter });
    if (awayAfter > awayBefore) changes.push({ type: 'goal', side: 'away', home: homeAfter, away: awayAfter });
    if (previous.status !== next.status) changes.push({ type: 'status', from: previous.status, to: next.status });
    return changes;
  }

  acceptIncident(matchId: string, incident: Incident): boolean {
    const key = `${matchId}:${incident.id ?? this.fallbackIncidentKey(incident)}`;
    if (this.incidentKeys.has(key)) return false;
    this.incidentKeys.add(key);
    return true;
  }

  seedIncidents(matchId: string, incidents: Incident[]): void {
    for (const incident of incidents) this.acceptIncident(matchId, incident);
  }

  shouldPoll(status: string): boolean {
    return LIVE_STATUSES.has(status) && !TERMINAL_STATUSES.has(status);
  }

  private fallbackIncidentKey(incident: Incident): string {
    return [incident.type, incident.time, incident.addedTime ?? '', incident.isHome ? 'home' : 'away', incident.player?.id ?? incident.player?.name ?? '', incident.playerIn?.id ?? incident.playerIn?.name ?? ''].join('|');
  }
}
