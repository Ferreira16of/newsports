import { useEffect, useState } from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import type { Match } from '../types';
import { isLive, isScheduled, score, statusLabel } from '../lib/format';
import { TeamLogo } from './ui';

/**
 * Placar do match center que colapsa para barra fina fixa ao rolar:
 * ao entrar, cartão navy com competição/rodada, minuto em destaque,
 * escudos grandes e placar até 64px; ao rolar, barra fina fixa com
 * times abreviados + placar + minuto sob a top bar.
 */
export default function ScoreHeader({
  match,
  onRefresh,
  refreshing,
}: {
  match: Match;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setCollapsed(window.scrollY > 220);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const live = isLive(match);
  const short = (name?: string) => (name ?? '').split(/\s+/).slice(0, 2).join(' ');

  return (
    <div className="score-header">
      <section className="score-header-card" aria-label="Placar da partida">
        <span className="score-header-tournament">
          <Trophy size={13} /> {match.tournament?.name || 'Futebol'}
          {match.round ? ` · ${match.round}` : ''}
        </span>
        <span className={`match-minute ${live ? '' : 'not-live'}`}>
          {live && <i aria-hidden="true" />}
          {statusLabel(match)}
        </span>
        <div className="score-header-teams">
          <div className="score-header-team">
            <TeamLogo name={match.homeTeam?.name ?? ''} logo={match.homeTeam?.logo} size={56} />
            <h2>{match.homeTeam?.name}</h2>
            <small>Mandante</small>
          </div>
          {isScheduled(match) ? (
            <strong className="score-header-vs">VS</strong>
          ) : (
            <strong className="score-header-score">{score(match)}</strong>
          )}
          <div className="score-header-team">
            <TeamLogo name={match.awayTeam?.name ?? ''} logo={match.awayTeam?.logo} size={56} />
            <h2>{match.awayTeam?.name}</h2>
            <small>Visitante</small>
          </div>
        </div>
        <button
          className="icon-button score-header-refresh"
          aria-label="Atualizar placar"
          onClick={onRefresh}
          type="button"
        >
          <RefreshCw size={15} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
        </button>
      </section>

      <div className={`score-header-compact ${collapsed ? 'visible' : ''}`} aria-hidden={!collapsed}>
        <span className={`score-header-compact-minute ${live ? '' : 'not-live'}`}>{statusLabel(match)}</span>
        <span className="score-header-compact-team">{short(match.homeTeam?.shortName || match.homeTeam?.name)}</span>
        <strong>{isScheduled(match) ? 'VS' : score(match)}</strong>
        <span className="score-header-compact-team away">{short(match.awayTeam?.shortName || match.awayTeam?.name)}</span>
      </div>
    </div>
  );
}
