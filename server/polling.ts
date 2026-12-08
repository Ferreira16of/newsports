// New Sports — PollingEngine (adaptado do backup para Supabase).
// Ciclo: live -> upsert -> compara placar/status com o estado anterior ->
// incidentes (priming na primeira visão, dedup por id no banco).
// O priming é persistente: uma partida vista pela PRIMEIRA vez no banco tem
// seus incidentes registrados sem notificar; depois, só os novos notificam.
// Isso sobrevive a reinícios serverless (o set em memória do backup não).
import type { Response } from 'express';
import { sportsProvider, normalizeStatus } from './provider.js';
import {
  addNotification,
  getKnownIncidentIds,
  getLastScore,
  getActiveStoredMatches,
  registerIncident,
  upsertMatch,
  markNotificationSent,
} from './store.js';
import { fanout } from './push.js';
import type { AppNotification, Incident, Match } from '../src/types.js';

export { normalizeStatus };
export { slugify } from './store.js';

export const LIVE_STATUSES = new Set([
  'inprogress',
  '1st_half',
  'halftime',
  '2nd_half',
  'extratime',
  'penalties',
]);

export interface ScoreState {
  home: number;
  away: number;
}

/** Lados que marcaram desde a leitura anterior. [] = sem gol; prev null = primeira leitura (não notifica). */
export function detectScoreChange(prev: ScoreState | null, next: ScoreState): Array<'home' | 'away'> {
  if (!prev) return [];
  const sides: Array<'home' | 'away'> = [];
  if (next.home > prev.home) sides.push('home');
  if (next.away > prev.away) sides.push('away');
  return sides;
}

/** Separa incidentes novos dos já conhecidos. Sem priming, nada notifica (o passado é só registrado). */
export function partitionIncidents(
  known: Set<string>,
  incidents: Incident[],
  primed: boolean,
): { fresh: Incident[]; notify: Incident[] } {
  const fresh = incidents.filter((i) => !known.has(String(i.id)));
  return { fresh, notify: primed ? fresh : [] };
}

async function runPool<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, Math.max(items.length, 1)) }, async () => {
    while (index < items.length) {
      const item = items[index];
      index += 1;
      try {
        await fn(item);
      } catch (error) {
        console.warn('[polling] item falhou:', (error as Error).message);
      }
    }
  });
  await Promise.all(workers);
}

export interface PollingStats {
  totalPolls: number;
  goalsDetected: number;
  cardsDetected: number;
  substitutionsDetected: number;
  lastPollTime: number;
  lastError: string | null;
  connectedClients: number;
  isRunning: boolean;
  polling: boolean;
}

export class PollingEngine {
  private intervalId: NodeJS.Timeout | null = null;
  private running = false;
  private polling = false;
  private readonly sseClients = new Set<Response>();
  private readonly stats = {
    totalPolls: 0,
    goalsDetected: 0,
    cardsDetected: 0,
    substitutionsDetected: 0,
    lastPollTime: 0,
    lastError: null as string | null,
  };

  start(intervalMs = 60_000): void {
    if (this.running) return;
    this.running = true;
    console.info(`[PollingEngine] polling a cada ${intervalMs} ms`);
    void this.poll();
    this.intervalId = setInterval(() => {
      void this.poll();
    }, intervalMs);
  }

  stop(): void {
    if (this.intervalId) clearInterval(this.intervalId);
    this.intervalId = null;
    this.running = false;
  }

  addSseClient(res: Response): void {
    this.sseClients.add(res);
    res.on('close', () => this.sseClients.delete(res));
  }

  broadcast(event: string, data: unknown): void {
    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.sseClients) {
      if (client.writableEnded || client.destroyed) {
        this.sseClients.delete(client);
        continue;
      }
      try {
        client.write(message);
      } catch {
        this.sseClients.delete(client);
      }
    }
  }

  async poll(): Promise<void> {
    if (this.polling) return;
    this.polling = true;
    this.stats.totalPolls += 1;
    this.stats.lastPollTime = Date.now();
    try {
      const matches = await sportsProvider.live();
      this.broadcast('live_update', { matches, timestamp: Date.now() });
      const liveIds = new Set(matches.map((m) => String(m.externalId ?? m.id)));
      for (const match of matches) {
        await this.processMatch(match);
      }
      // Partidas que estavam ao vivo no banco e sumiram do live: podem ter
      // terminado. Confere o status real antes de notificar o fim.
      await this.checkDisappearedMatches(liveIds);
      this.stats.lastError = null;
    } catch (error) {
      this.stats.lastError = error instanceof Error ? error.message : String(error);
      console.error('[PollingEngine]', error);
    } finally {
      this.polling = false;
    }
  }

  private async processMatch(match: Match): Promise<void> {
    const externalId = String(match.externalId ?? match.id);
    const home = match.homeScore?.current ?? 0;
    const away = match.awayScore?.current ?? 0;
    const prev = await getLastScore(externalId).catch(() => null);
    const { created } = await upsertMatch(match);
    if (prev) {
      for (const side of detectScoreChange(prev, { home, away })) {
        await this.handleGoal(match, side, home, away);
      }
      if (match.status !== prev.status) {
        await this.handleStatusChange(match, prev.status, match.status);
      }
    }
    if (LIVE_STATUSES.has(match.status)) {
      await this.checkIncidents(match, created);
    }
  }

  private async checkDisappearedMatches(liveIds: Set<string>): Promise<void> {
    let stored: Array<{ external_id: string; status: string }> = [];
    try {
      stored = await getActiveStoredMatches();
    } catch {
      return;
    }
    const gone = stored.filter((s) => !liveIds.has(s.external_id));
    await runPool(gone, 5, async (row) => {
      const match = await sportsProvider.match(row.external_id).catch(() => null);
      if (!match) return;
      const prev = await getLastScore(row.external_id).catch(() => null);
      await upsertMatch(match);
      if (prev && match.status !== prev.status) {
        await this.handleStatusChange(match, prev.status, match.status);
      }
    });
  }

  private async checkIncidents(match: Match, justCreated: boolean): Promise<void> {
    const externalId = String(match.externalId ?? match.id);
    let incidents: Incident[] = [];
    try {
      incidents = (await sportsProvider.incidents(externalId)) ?? [];
    } catch (error) {
      console.warn(`[PollingEngine] incidents ${externalId}:`, (error as Error).message);
      return;
    }
    if (incidents.length === 0) return;
    // Priming: partida vista pela primeira vez -> registra tudo sem notificar.
    if (justCreated) {
      for (const incident of incidents) {
        await registerIncident(externalId, incident, match).catch(() => undefined);
      }
      return;
    }
    const known = await getKnownIncidentIds(externalId).catch(() => new Set<string>());
    const { fresh, notify } = partitionIncidents(known, incidents, true);
    for (const incident of fresh) {
      await registerIncident(externalId, incident, match).catch(() => undefined);
    }
    for (const incident of notify) {
      await this.processNewIncident(match, incident);
    }
  }

  private async processNewIncident(match: Match, incident: Incident): Promise<void> {
    const player = incident.player?.name ?? incident.playerIn?.name ?? 'Jogador';
    if (incident.type === 'yellowCard' || incident.type === 'redCard' || incident.type === 'yellowRedCard') {
      this.stats.cardsDetected += 1;
      const red = incident.type !== 'yellowCard';
      const externalId = String(match.externalId ?? match.id);
      await this.emitNotification(
        {
          type: 'CARD',
          title: `${red ? '🟥 CARTÃO VERMELHO' : '🟨 CARTÃO AMARELO'}: ${player}`,
          message: `${player} (${incident.isHome ? match.homeTeam.name : match.awayTeam.name}) aos ${incident.time}'`,
          matchId: externalId,
          dedupeKey: `card:${externalId}:${incident.id}`,
        },
        match,
      );
    } else if (incident.type === 'substitution') {
      this.stats.substitutionsDetected += 1;
      this.broadcast('match_incident', { matchId: match.id, incident });
    } else if (incident.type === 'goal') {
      // O gol já foi notificado pela comparação de placar; aqui só o lance.
      this.broadcast('match_incident', { matchId: match.id, incident });
    }
  }

  private async handleGoal(match: Match, side: 'home' | 'away', home: number, away: number): Promise<void> {
    this.stats.goalsDetected += 1;
    const team = side === 'home' ? match.homeTeam : match.awayTeam;
    const externalId = String(match.externalId ?? match.id);
    await this.emitNotification(
      {
        type: 'GOAL',
        title: `⚽ GOOOL DO ${team.name.toUpperCase()}!`,
        message: `${match.homeTeam.name} ${home} x ${away} ${match.awayTeam.name} (${match.minute ?? 'Ao vivo'})`,
        matchId: externalId,
        dedupeKey: `goal:${externalId}:${home}-${away}`,
      },
      match,
    );
    this.broadcast('goal_alert', {
      matchId: match.id,
      match,
      scoringTeam: team.name,
      newScore: `${home} x ${away}`,
      minute: match.minute,
    });
  }

  private async handleStatusChange(match: Match, oldStatus: string, status: string): Promise<void> {
    let type: AppNotification['type'] | null = null;
    let title = '';
    let message = '';
    const externalId = String(match.externalId ?? match.id);
    const score = `${match.homeScore?.current ?? 0} x ${match.awayScore?.current ?? 0}`;
    if (LIVE_STATUSES.has(status) && !LIVE_STATUSES.has(oldStatus)) {
      type = 'MATCH_START';
      title = '⏱️ BOLA ROLANDO!';
      message = `${match.homeTeam.name} x ${match.awayTeam.name} começou!`;
    } else if (status === 'halftime' && oldStatus !== 'halftime') {
      type = 'SYSTEM';
      title = '⏸️ INTERVALO';
      message = `${match.homeTeam.name} x ${match.awayTeam.name} chegou ao intervalo.`;
    } else if (status === 'finished' && oldStatus !== 'finished') {
      type = 'MATCH_END';
      title = '🏁 FIM DE JOGO';
      message = `${match.homeTeam.name} ${score} ${match.awayTeam.name}`;
    }
    if (!type) return;
    await this.emitNotification(
      {
        type,
        title,
        message,
        matchId: externalId,
        dedupeKey: `${type.toLowerCase()}:${externalId}`,
      },
      match,
    );
  }

  private async emitNotification(
    input: { type: AppNotification['type']; title: string; message: string; matchId?: string; dedupeKey?: string },
    match?: Match,
  ): Promise<AppNotification | null> {
    const notification = await addNotification(input).catch((error: unknown) => {
      console.warn('[polling] addNotification falhou:', (error as Error).message);
      return null;
    });
    if (!notification) return null; // dedup: já existia
    this.broadcast('notification', notification);
    const sent = await fanout(notification, match).catch(() => 0);
    if (sent > 0) {
      await markNotificationSent(notification.id).catch(() => undefined);
    }
    return notification;
  }

  getStats(): PollingStats {
    return {
      ...this.stats,
      connectedClients: this.sseClients.size,
      isRunning: this.running,
      polling: this.polling,
    };
  }
}

export const pollingEngine = new PollingEngine();
