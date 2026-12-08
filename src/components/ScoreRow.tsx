import { useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import type { Incident, Match } from '../types';
import { getMatchIncidents } from '../lib/api';
import { isLive, score, statusLabel } from '../lib/format';
import { getLocalizedIncident } from '../utils/sportsTranslator';
import { TeamLogo } from './ui';

/**
 * Linha densa de jogo expansível (substitui LiveMatchRow e MatchCard
 * nas listas): minuto, escudos, nomes, placar. Tocar expande e mostra
 * os últimos 3 eventos da partida (dado real) + link "Ver jogo".
 * Gol nos últimos 5 min ganha destaque com borda lateral de acento.
 */
export default function ScoreRow({ match }: { match: Match }) {
  const [expanded, setExpanded] = useState(false);
  const [incidents, setIncidents] = useState<Incident[] | null>(null);
  const [loadingIncidents, setLoadingIncidents] = useState(false);

  const live = isLive(match);
  const recentGoal =
    live &&
    match.lastGoalTeam &&
    match.lastGoalTimestamp &&
    Date.now() - match.lastGoalTimestamp * (match.lastGoalTimestamp < 1_000_000_000_000 ? 1000 : 1) < 5 * 60 * 1000;

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    if (next && incidents === null && !loadingIncidents) {
      setLoadingIncidents(true);
      getMatchIncidents(match.id)
        .then((list) => {
          const sorted = [...list].sort((a, b) => b.time - a.time || (b.addedTime ?? 0) - (a.addedTime ?? 0));
          setIncidents(sorted.slice(0, 3));
        })
        .catch(() => setIncidents([]))
        .finally(() => setLoadingIncidents(false));
    }
  };

  return (
    <div className={`score-row ${recentGoal ? 'recent-goal' : ''}`}>
      <button type="button" className="score-row-head" onClick={toggle} aria-expanded={expanded}>
        <span className={`score-row-minute ${live ? '' : 'not-live'}`}>
          {live && <i aria-hidden="true" />}
          {statusLabel(match)}
        </span>
        <span className="score-row-team">
          <TeamLogo name={match.homeTeam?.name ?? ''} logo={match.homeTeam?.logo} size={24} />
          <b>{match.homeTeam?.name}</b>
        </span>
        <strong className="score-row-score">{score(match)}</strong>
        <span className="score-row-team away">
          <b>{match.awayTeam?.name}</b>
          <TeamLogo name={match.awayTeam?.name ?? ''} logo={match.awayTeam?.logo} size={24} />
        </span>
        <ChevronDown size={15} className={`score-row-chevron ${expanded ? 'open' : ''}`} aria-hidden="true" />
      </button>
      {expanded && (
        <div className="score-row-detail">
          {loadingIncidents ? (
            <p className="score-row-detail-loading">Carregando os últimos lances…</p>
          ) : incidents && incidents.length > 0 ? (
            <ul className="score-row-events">
              {incidents.map((inc) => {
                const localized = getLocalizedIncident(inc, match.homeTeam?.name ?? '', match.awayTeam?.name ?? '');
                return (
                  <li key={String(inc.id)}>
                    <b>
                      {inc.time}'{inc.addedTime ? `+${inc.addedTime}` : ''}
                    </b>
                    <span>{localized.actionTitle}</span>
                    {inc.type === 'goal' && inc.homeScore !== undefined && (
                      <strong>
                        {inc.homeScore} x {inc.awayScore}
                      </strong>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="score-row-detail-loading">Nenhum lance registrado ainda para esta partida.</p>
          )}
          <a className="text-link" href={`/jogo/${encodeURIComponent(String(match.id))}`}>
            Ver jogo <ArrowRight size={13} />
          </a>
        </div>
      )}
    </div>
  );
}
