import { Response } from 'express';
import { sportsProvider } from './provider';
import { db } from './db';
import type { AppNotification, Incident, Match } from '../src/types';

const LIVE_STATUSES = new Set(['inprogress', '1st_half', 'halftime', '2nd_half', 'extratime', 'penalties']);
class PollingEngine {
  private intervalId: NodeJS.Timeout | null = null;
  private running = false;
  private polling = false;
  private readonly sseClients = new Set<Response>();
  private readonly incidentsPrimed = new Set<string>();
  private readonly stats = { totalPolls: 0, goalsDetected: 0, cardsDetected: 0, substitutionsDetected: 0, lastPollTime: 0, lastError: null as string | null };
  start(intervalMs = 15000) { if (this.running) return; this.running = true; console.info(`[PollingEngine] polling global a cada ${intervalMs} ms`); void this.poll(); this.intervalId = setInterval(() => { void this.poll(); }, intervalMs); }
  stop() { if (this.intervalId) clearInterval(this.intervalId); this.intervalId = null; this.running = false; }
  addSseClient(res: Response) { this.sseClients.add(res); res.on('close', () => this.sseClients.delete(res)); }
  broadcast(event: string, data: unknown) { const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`; for (const client of this.sseClients) { if (client.writableEnded || client.destroyed) { this.sseClients.delete(client); continue; } try { client.write(message); } catch { this.sseClients.delete(client); } } }
  async poll() {
    if (this.polling) return; this.polling = true; this.stats.totalPolls += 1; this.stats.lastPollTime = Date.now();
    try {
      const matches = await sportsProvider.live();
      this.broadcast('live_update', { matches, timestamp: Date.now() });
      for (const match of matches) {
        if (!LIVE_STATUSES.has(match.status)) continue;
        const id = String(match.id || match.externalId);
        const home = match.homeScore?.current ?? 0; const away = match.awayScore?.current ?? 0;
        const previous = db.getLastMatchScore(id);
        if (previous) {
          if (home > previous.home) this.handleGoalDetected(match, 'home', home, away);
          if (away > previous.away) this.handleGoalDetected(match, 'away', home, away);
          if (match.status !== previous.status) this.handleStatusChange(match, previous.status, match.status);
        }
        db.setLastMatchScore(id, { home, away, status: match.status });
        await this.checkIncidents(match);
      }
      this.stats.lastError = null;
    } catch (error) { this.stats.lastError = error instanceof Error ? error.message : String(error); console.error('[PollingEngine]', error); }
    finally { this.polling = false; }
  }
  private async checkIncidents(match: Match) {
    const id = String(match.id || match.externalId);
    try {
      const incidents = await sportsProvider.incidents(id) || [];
      if (!this.incidentsPrimed.has(id)) { incidents.forEach(incident => db.registerIncident(id, incident.id)); this.incidentsPrimed.add(id); return; }
      for (const incident of incidents) { if (db.isIncidentKnown(id, incident.id)) continue; db.registerIncident(id, incident.id); this.processNewIncident(match, incident); }
    } catch (error) { console.warn(`[PollingEngine] incidents ${id}:`, error); }
  }
  private processNewIncident(match: Match, incident: Incident) {
    const player = incident.player?.name || incident.playerIn?.name || 'Jogador';
    if (incident.type === 'yellowCard' || incident.type === 'redCard' || incident.type === 'yellowRedCard') {
      this.stats.cardsDetected += 1; const red = incident.type !== 'yellowCard';
      const notification = db.addNotification({ type: 'CARD', title: `${red ? '🟥 CARTÃO VERMELHO' : '🟨 CARTÃO AMARELO'}: ${player}`, message: `${player} (${incident.isHome ? match.homeTeam.name : match.awayTeam.name}) aos ${incident.time}'`, matchId: match.id, homeTeam: match.homeTeam.name, awayTeam: match.awayTeam.name, score: `${match.homeScore.current ?? 0} x ${match.awayScore.current ?? 0}`, minute: incident.time });
      this.broadcast('notification', notification);
    } else if (incident.type === 'substitution') this.stats.substitutionsDetected += 1;
    else if (incident.type === 'goal') this.broadcast('match_incident', { matchId: match.id, incident });
  }
  private handleGoalDetected(match: Match, side: 'home' | 'away', home: number, away: number) {
    this.stats.goalsDetected += 1; const team = side === 'home' ? match.homeTeam : match.awayTeam;
    const notification = db.addNotification({ type: 'GOAL', title: `⚽ GOOOL DO ${team.name.toUpperCase()}!`, message: `${match.homeTeam.name} ${home} x ${away} ${match.awayTeam.name} (${match.minute || 'Ao vivo'})`, matchId: match.id, homeTeam: match.homeTeam.name, awayTeam: match.awayTeam.name, score: `${home} x ${away}`, minute: match.minute });
    this.broadcast('notification', notification); this.broadcast('goal_alert', { matchId: match.id, match, scoringTeam: team.name, newScore: `${home} x ${away}`, minute: match.minute });
  }
  private handleStatusChange(match: Match, oldStatus: string, status: string) {
    let type: AppNotification['type'] | null = null; let title = ''; let message = '';
    if (LIVE_STATUSES.has(status) && !LIVE_STATUSES.has(oldStatus)) { type = 'MATCH_START'; title = '⏱️ BOLA ROLANDO!'; message = `${match.homeTeam.name} x ${match.awayTeam.name} começou!`; }
    else if (status === 'halftime' && oldStatus !== 'halftime') { type = 'SYSTEM'; title = '⏸️ INTERVALO'; message = `${match.homeTeam.name} x ${match.awayTeam.name} chegou ao intervalo.`; }
    else if (status === 'finished' && oldStatus !== 'finished') { type = 'MATCH_END'; title = '🏁 FIM DE JOGO'; message = `${match.homeTeam.name} ${match.homeScore.current ?? 0} x ${match.awayScore.current ?? 0} ${match.awayTeam.name}`; }
    if (!type) return; const notification = db.addNotification({ type, title, message, matchId: match.id, homeTeam: match.homeTeam.name, awayTeam: match.awayTeam.name }); this.broadcast('notification', notification);
  }
  triggerSimulatedGoal(team = 'Palmeiras', opponent = 'Flamengo', score = '2 x 0', scorer = 'Jogador', minute: string | number = "67'") { const notification = db.addNotification({ type: 'GOAL', title: `⚽ GOOOL DO ${team.toUpperCase()}!`, message: `${team} ${score} ${opponent} — ${minute} (${scorer})`, matchId: 'simulado', homeTeam: team, awayTeam: opponent, score, minute }); this.broadcast('notification', notification); this.broadcast('goal_alert', { matchId: 'simulado', scoringTeam: team, newScore: score, scorer, minute }); return notification; }
  triggerSimulatedCard(team = 'Flamengo', player = 'Jogador', isRed = false, minute: string | number = "81'") { const notification = db.addNotification({ type: 'CARD', title: `${isRed ? '🟥 VERMELHO' : '🟨 AMARELO'}: ${player}`, message: `${player} (${team}) aos ${minute}`, matchId: 'simulado', homeTeam: 'Palmeiras', awayTeam: team, minute }); this.broadcast('notification', notification); return notification; }
  getStats() { return { ...this.stats, connectedClients: this.sseClients.size, isRunning: this.running, polling: this.polling }; }
}
export const pollingEngine = new PollingEngine();
