import { Response } from 'express';
import { SofascoreProvider } from './sofascore';
import { db } from './db';
import { AppNotification, Match, Incident } from '../src/types';
import { extractPlayerAndTeam, translateCommentary } from '../src/utils/sportsTranslator';

class PollingEngine {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;
  private sseClients: Set<Response> = new Set();
  private stats = {
    totalPolls: 0,
    goalsDetected: 0,
    cardsDetected: 0,
    substitutionsDetected: 0,
    lastPollTime: 0,
    lastError: null as string | null
  };

  start(intervalMs = 12000) {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log(`[PollingEngine] Started live sports polling loop (${intervalMs / 1000}s interval)`);
    
    // Initial run immediately
    this.poll();

    this.intervalId = setInterval(() => {
      this.poll();
    }, intervalMs);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
  }

  // Register SSE Client
  addSseClient(res: Response) {
    this.sseClients.add(res);
    res.on('close', () => {
      this.sseClients.delete(res);
    });
  }

  // Broadcast event to all SSE clients
  broadcast(event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.sseClients) {
      try {
        client.write(payload);
      } catch (err) {
        this.sseClients.delete(client);
      }
    }
  }

  // Polling step
  async poll() {
    this.stats.totalPolls++;
    this.stats.lastPollTime = Date.now();

    try {
      // 1. Fetch live matches from Sofascore provider
      const liveMatches = await SofascoreProvider.getLiveMatches();
      
      // Broadcast fresh live scores to connected clients
      this.broadcast('live_update', { matches: liveMatches, timestamp: Date.now() });

      // 2. Loop through active matches to detect score changes and new incidents
      for (const match of liveMatches.slice(0, 10)) { // top 10 active matches
        const matchId = match.id || match.externalId;
        const currentHomeScore = match.homeScore?.current ?? 0;
        const currentAwayScore = match.awayScore?.current ?? 0;
        const currentStatus = match.status;

        const previousScore = db.getLastMatchScore(matchId);

        if (previousScore) {
          // Detect Home Goal
          if (currentHomeScore > previousScore.home) {
            this.handleGoalDetected(match, 'home', currentHomeScore, currentAwayScore);
          }
          // Detect Away Goal
          if (currentAwayScore > previousScore.away) {
            this.handleGoalDetected(match, 'away', currentHomeScore, currentAwayScore);
          }
          // Detect Match Period Change (e.g. Halftime or Ended)
          if (currentStatus !== previousScore.status) {
            this.handleStatusChange(match, previousScore.status, currentStatus);
          }
        }

        // Save new score state
        db.setLastMatchScore(matchId, {
          home: currentHomeScore,
          away: currentAwayScore,
          status: currentStatus
        });

        // 3. Process incidents if match is in-progress
        if (match.status !== 'notstarted' && match.status !== 'scheduled') {
          this.checkIncidents(match);
        }
      }

      this.stats.lastError = null;
    } catch (err: any) {
      this.stats.lastError = err.message || String(err);
      console.error('[PollingEngine] Error during poll:', err);
    }
  }

  private async checkIncidents(match: Match) {
    const matchId = match.id || match.externalId;
    try {
      const incidents = await SofascoreProvider.getMatchIncidents(matchId);
      for (const inc of incidents) {
        const incidentId = inc.id || `${inc.time}_${inc.type}_${inc.player?.name || 'p'}`;
        if (!db.isIncidentKnown(matchId, incidentId)) {
          // New incident!
          db.registerIncident(matchId, incidentId);
          this.processNewIncident(match, inc);
        }
      }
    } catch (e) {
      // ignore
    }
  }

  private processNewIncident(match: Match, inc: Incident) {
    const defaultTeamName = inc.isHome ? match.homeTeam.name : match.awayTeam.name;
    const { playerName: parsedPlayer, teamName: parsedTeam } = extractPlayerAndTeam(inc.text);
    const resolvedPlayerName = inc.player?.name || parsedPlayer || 'Jogador';
    const resolvedTeamName = parsedTeam || defaultTeamName;

    if (inc.type === 'yellowCard' || inc.type === 'redCard' || inc.type === 'yellowRedCard') {
      this.stats.cardsDetected++;
      const isRed = inc.type === 'redCard' || inc.type === 'yellowRedCard';
      const cardEmoji = isRed ? '🟥' : '🟨';
      const cardTypeLabel = isRed ? 'CARTÃO VERMELHO' : 'CARTÃO AMARELO';

      // Build clean reason if specifically present (e.g. "por falta dura" or "por reclamação")
      let cleanReason = '';
      if (inc.reason) {
        const tr = translateCommentary(inc.reason);
        if (!tr.toLowerCase().includes('cartão') && !tr.toLowerCase().includes(resolvedPlayerName.toLowerCase())) {
          cleanReason = ` — ${tr}`;
        }
      }

      const messageText = `${resolvedPlayerName} (${resolvedTeamName}) aos ${inc.time}'${cleanReason}`;

      const notif: Omit<AppNotification, 'id' | 'timestamp' | 'read'> = {
        type: 'CARD',
        title: `${cardEmoji} ${cardTypeLabel}: ${resolvedPlayerName}`,
        message: messageText,
        matchId: match.id,
        homeTeam: match.homeTeam.name,
        awayTeam: match.awayTeam.name,
        score: `${match.homeScore.current ?? 0} x ${match.awayScore.current ?? 0}`,
        minute: inc.time
      };
      const created = db.addNotification(notif);
      this.broadcast('notification', created);
    } else if (inc.type === 'substitution') {
      this.stats.substitutionsDetected++;
    }
  }

  private handleGoalDetected(match: Match, side: 'home' | 'away', homeScore: number, awayScore: number) {
    this.stats.goalsDetected++;
    const scoringTeam = side === 'home' ? match.homeTeam : match.awayTeam;
    
    console.log(`[PollingEngine] ⚽ GOAL DETECTED! ${match.homeTeam.name} ${homeScore} x ${awayScore} ${match.awayTeam.name}`);

    const notif: Omit<AppNotification, 'id' | 'timestamp' | 'read'> = {
      type: 'GOAL',
      title: `⚽ GOOOOL DO ${scoringTeam.name.toUpperCase()}!`,
      message: `${match.homeTeam.name} ${homeScore} x ${awayScore} ${match.awayTeam.name} (${match.minute || 'Ao Vivo'})`,
      matchId: match.id,
      homeTeam: match.homeTeam.name,
      awayTeam: match.awayTeam.name,
      score: `${homeScore} x ${awayScore}`,
      minute: match.minute
    };

    const created = db.addNotification(notif);
    this.broadcast('notification', created);
    this.broadcast('goal_alert', {
      matchId: match.id,
      match,
      scoringTeam: scoringTeam.name,
      newScore: `${homeScore} x ${awayScore}`,
      minute: match.minute
    });
  }

  private handleStatusChange(match: Match, oldStatus: string, newStatus: string) {
    if (newStatus === '1st_half' && (oldStatus === 'notstarted' || oldStatus === 'scheduled')) {
      const notif = db.addNotification({
        type: 'MATCH_START',
        title: `⏱️ BOLA ROLANDO!`,
        message: `${match.homeTeam.name} x ${match.awayTeam.name} começou!`,
        matchId: match.id,
        homeTeam: match.homeTeam.name,
        awayTeam: match.awayTeam.name
      });
      this.broadcast('notification', notif);
    } else if (newStatus === 'finished' && oldStatus !== 'finished') {
      const notif = db.addNotification({
        type: 'MATCH_END',
        title: `🏁 FIM DE JOGO!`,
        message: `${match.homeTeam.name} ${match.homeScore.current ?? 0} x ${match.awayScore.current ?? 0} ${match.awayTeam.name}`,
        matchId: match.id,
        homeTeam: match.homeTeam.name,
        awayTeam: match.awayTeam.name,
        score: `${match.homeScore.current ?? 0} x ${match.awayScore.current ?? 0}`
      });
      this.broadcast('notification', notif);
    }
  }

  // Simulation test helper for user / admin verification
  triggerSimulatedGoal(teamName = 'Palmeiras', opponentName = 'Flamengo', newScore = '3 x 1', scorer = 'Raphael Veiga', minute = "78'") {
    this.stats.goalsDetected++;
    const notif = db.addNotification({
      type: 'GOAL',
      title: `⚽ GOOOOL DO ${teamName.toUpperCase()}!`,
      message: `${teamName} ${newScore} ${opponentName} — ${minute} (${scorer})`,
      matchId: 1189201,
      homeTeam: teamName,
      awayTeam: opponentName,
      score: newScore,
      minute
    });

    this.broadcast('notification', notif);
    this.broadcast('goal_alert', {
      matchId: 1189201,
      scoringTeam: teamName,
      newScore,
      scorer,
      minute
    });

    return notif;
  }

  triggerSimulatedCard(teamName = 'Flamengo', player = 'Gerson', isRed = false, minute = "81'") {
    this.stats.cardsDetected++;
    const cardEmoji = isRed ? '🟥' : '🟨';
    const cardLabel = isRed ? 'CARTÃO VERMELHO' : 'CARTÃO AMARELO';
    const notif = db.addNotification({
      type: 'CARD',
      title: `${cardEmoji} ${cardLabel}: ${player}`,
      message: `${player} (${teamName}) aos ${minute}`,
      matchId: 1189201,
      homeTeam: 'Palmeiras',
      awayTeam: 'Flamengo',
      minute
    });

    this.broadcast('notification', notif);
    return notif;
  }

  getStats() {
    return {
      ...this.stats,
      connectedClients: this.sseClients.size,
      isRunning: this.isRunning
    };
  }
}

export const pollingEngine = new PollingEngine();
