import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Trophy } from 'lucide-react';
import type { Incident, Match } from '../types';
import { isLive, isScheduled, score, statusLabel } from '../lib/format';
import { surnameOf } from '../lib/match';
import { TeamLogo, competitionColor } from './ui';

/**
 * Placar-herói do match center que colapsa para barra fina fixa ao
 * rolar: ao entrar, cartão navy com competição/rodada, minuto em pill,
 * escudos grandes e placar até 64px; ao rolar, barra fina fixa com
 * times abreviados + placar + minuto sob a top bar.
 *
 * O botão refresh do cartão saiu (§2 da especificação): o topo da
 * página e a StickyActionBar já têm Atualizar — três botões de
 * refresh na mesma página era ruído.
 */
export default function ScoreHeader({ match, incidents = [] }: { match: Match; incidents?: Incident[] }) {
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
  // Gols em texto cinza sob o placar (§5.2, Flashscore): "23' Nome ·
  // 67' Nome". Só com dado real de incidente — sem gols, sem linha.
  // Sobrenome (não o nome completo): a linha de 6 gols cabia cortada
  // ("86' L...") — com sobrenome ela quebra em 2 linhas limpas.
  const goalLines = incidents
    .filter((i) => i.type === 'goal')
    .sort((a, b) => a.time - b.time || (a.addedTime ?? 0) - (b.addedTime ?? 0))
    .map((g) => {
      const name = g.player?.name
        ? surnameOf(g.player.name)
        : (g.isHome ? match.homeTeam?.name : match.awayTeam?.name) ?? '';
      return `${g.time}'${g.addedTime ? `+${g.addedTime}` : ''} ${name}`;
    });

  return (
    <div className="score-header">
      <section
        className="score-header-card"
        aria-label="Placar da partida"
        style={{ '--group-color': competitionColor(match.tournament?.name || 'Futebol') } as CSSProperties}
      >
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
        {goalLines.length > 0 && <p className="score-header-goals">⚽ {goalLines.join(' · ')}</p>}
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
