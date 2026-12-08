import { useState } from 'react';
import { Star } from 'lucide-react';
import type { Match } from '../types';
import { formatTime, isFinished, isLive } from '../lib/format';
import { followPushMatch } from '../lib/api';
import { getPushEndpoint, loadFollowedMatches, saveFollowedMatches } from '../lib/push';
import { TeamLogo } from './ui';

/** Selo de período (só com dado de status; sem dado, sem selo — nunca inventar). */
function periodBadge(status: Match['status']): string | null {
  switch (status) {
    case '1st_half':
      return '1ºT';
    case '2nd_half':
      return '2ºT';
    case 'halftime':
      return 'INT';
    case 'extratime':
      return 'PROR';
    case 'penalties':
      return 'PÊN';
    default:
      return null;
  }
}

/**
 * Linha de jogo v2 (§2.1, Sofascore §8.1): ~56px, 2 linhas de time,
 * placar em 2 linhas em negrito (o elemento mais pesado da linha),
 * minuto vermelho ao vivo + selo de período, estrela de favorito no
 * extremo direito. Clicar abre o `MatchSummaryPanel` — a expansão
 * inline morreu. A estrela é um botão separado (não abre o painel).
 * Gol nos últimos 5 min mantém o destaque com borda lateral de acento.
 */
export default function ScoreRow({ match, onOpen }: { match: Match; onOpen?: (match: Match) => void }) {
  const [followed, setFollowed] = useState(() => loadFollowedMatches().includes(String(match.id)));

  const live = isLive(match);
  const finished = isFinished(match);
  const homeScore = match.homeScore?.current;
  const awayScore = match.awayScore?.current;
  const winner: 'home' | 'away' | null =
    finished && homeScore !== undefined && awayScore !== undefined
      ? homeScore > awayScore
        ? 'home'
        : awayScore > homeScore
          ? 'away'
          : null
      : null;

  const recentGoal =
    live &&
    match.lastGoalTeam &&
    match.lastGoalTimestamp &&
    Date.now() - match.lastGoalTimestamp * (match.lastGoalTimestamp < 1_000_000_000_000 ? 1000 : 1) < 5 * 60 * 1000;

  const minuteLabel = live
    ? typeof match.minute === 'string' && match.minute
      ? match.minute
      : match.minute
        ? `${match.minute}'`
        : 'AO VIVO'
    : finished
      ? 'Fim'
      : formatTime(match.startTimestamp);
  const period = live ? periodBadge(match.status) : null;

  const open = () => {
    if (onOpen) onOpen(match);
    else window.location.href = `/jogo/${encodeURIComponent(String(match.id))}`;
  };

  const toggleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !followed;
    setFollowed(next);
    const list = loadFollowedMatches();
    saveFollowedMatches(next ? [...new Set([...list, String(match.id)])] : list.filter((x) => x !== String(match.id)));
    if (next) {
      try {
        const endpoint = await getPushEndpoint();
        if (endpoint) await followPushMatch(endpoint, match.id);
      } catch {
        /* salvo localmente; o push sincroniza quando ativado */
      }
    }
  };

  const scoreText =
    live || finished
      ? `${homeScore ?? '–'} x ${awayScore ?? '–'}`
      : `às ${formatTime(match.startTimestamp)}`;
  const ariaLabel = `${match.homeTeam?.name ?? ''} ${scoreText} ${match.awayTeam?.name ?? ''}, ${minuteLabel}${live ? ', ao vivo' : ''} — abrir resumo`;

  return (
    <div className={`score-row ${recentGoal ? 'recent-goal' : ''}`}>
      <button type="button" className="score-row-head" onClick={open} aria-label={ariaLabel}>
        <span className="score-row-time">
          <span className={`score-row-minute ${live ? '' : 'not-live'}`}>
            {live && <i aria-hidden="true" />}
            {minuteLabel}
          </span>
          {period && <span className="score-row-period">{period}</span>}
        </span>
        <span className="score-row-teams">
          <span className={`score-row-team ${winner === 'home' ? 'winner' : ''}`}>
            <TeamLogo name={match.homeTeam?.name ?? ''} logo={match.homeTeam?.logo} size={20} />
            <b>{match.homeTeam?.name}</b>
          </span>
          <span className={`score-row-team ${winner === 'away' ? 'winner' : ''}`}>
            <TeamLogo name={match.awayTeam?.name ?? ''} logo={match.awayTeam?.logo} size={20} />
            <b>{match.awayTeam?.name}</b>
          </span>
        </span>
        <span className="score-row-scores">
          <b className={live ? 'live' : winner === 'home' ? 'winner' : finished ? '' : 'future'}>
            {live || finished ? (homeScore ?? '–') : '–'}
          </b>
          <b className={live ? 'live' : winner === 'away' ? 'winner' : finished ? '' : 'future'}>
            {live || finished ? (awayScore ?? '–') : '–'}
          </b>
        </span>
      </button>
      <button
        type="button"
        className={`score-row-star ${followed ? 'active' : ''}`}
        onClick={toggleFollow}
        aria-label={followed ? `Deixar de acompanhar ${match.homeTeam?.name} x ${match.awayTeam?.name}` : `Acompanhar ${match.homeTeam?.name} x ${match.awayTeam?.name}`}
        aria-pressed={followed}
      >
        <Star size={16} fill={followed ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
}
