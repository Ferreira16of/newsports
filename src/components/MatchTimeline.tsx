import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Incident } from '../types';
import { getLocalizedIncident } from '../utils/sportsTranslator';

/**
 * Linha do tempo de eventos da partida (Flask): trilho de minuto à
 * esquerda, grupos colapsáveis por período com o placar ao fim de
 * cada grupo, lances como cartões (gols em destaque).
 */

function incidentIcon(type: Incident['type']): string {
  switch (type) {
    case 'goal':
      return '⚽';
    case 'yellowCard':
      return '🟨';
    case 'redCard':
    case 'yellowRedCard':
      return '🟥';
    case 'substitution':
      return '🔄';
    case 'var':
      return '📺';
    case 'penaltyMissed':
      return '❌';
    default:
      return '•';
  }
}

function periodOf(inc: Incident): string {
  if (inc.time > 90) return 'Prorrogação';
  if (inc.time > 45) return '2º tempo';
  return '1º tempo';
}

export default function MatchTimeline({
  incidents,
  homeName,
  awayName,
  homeScore,
  awayScore,
}: {
  incidents: Incident[];
  homeName: string;
  awayName: string;
  homeScore?: number;
  awayScore?: number;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const sorted = [...incidents]
    .filter((i) => i.type !== 'period')
    .sort((a, b) => a.time - b.time || (a.addedTime ?? 0) - (b.addedTime ?? 0));

  const groups = new Map<string, Incident[]>();
  for (const inc of sorted) {
    const p = periodOf(inc);
    const list = groups.get(p) ?? [];
    list.push(inc);
    groups.set(p, list);
  }
  const order = ['1º tempo', '2º tempo', 'Prorrogação'];
  const ordered = Array.from(groups.entries()).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));

  return (
    <div className="match-timeline">
      {ordered.map(([period, list]) => {
        const isCollapsed = Boolean(collapsed[period]);
        const lastGoal = [...list].reverse().find((i) => i.type === 'goal' && i.homeScore !== undefined);
        const endScore =
          lastGoal && period !== ordered[ordered.length - 1][0]
            ? `${lastGoal.homeScore} x ${lastGoal.awayScore}`
            : homeScore !== undefined
              ? `${homeScore} x ${awayScore}`
              : null;
        return (
          <section className="match-timeline-group" key={period}>
            <button
              type="button"
              className="match-timeline-group-head"
              onClick={() => setCollapsed((c) => ({ ...c, [period]: !c[period] }))}
              aria-expanded={!isCollapsed}
            >
              <ChevronDown size={15} className={isCollapsed ? '' : 'open'} aria-hidden="true" />
              {period}
              <span className="match-timeline-group-score">{endScore ? `Placar: ${endScore}` : ''}</span>
            </button>
            {!isCollapsed && (
              <ol className="match-timeline-list">
                {list.map((inc) => {
                  const localized = getLocalizedIncident(inc, homeName, awayName);
                  const isGoal = inc.type === 'goal';
                  return (
                    <li key={String(inc.id)} className={`match-timeline-item ${isGoal ? 'goal' : ''}`}>
                      <b className="match-timeline-minute">
                        {inc.time}'{inc.addedTime ? `+${inc.addedTime}` : ''}
                      </b>
                      <span className="match-timeline-icon" aria-hidden="true">
                        {incidentIcon(inc.type)}
                      </span>
                      <span className="match-timeline-text">
                        <strong>{localized.actionTitle}</strong>
                        {inc.assist1?.name && <small>Assistência: {inc.assist1.name}</small>}
                        {inc.type === 'substitution' && inc.playerOut?.name && <small>Sai: {inc.playerOut.name}</small>}
                        {localized.translatedText && <small>{localized.translatedText}</small>}
                        <small className="match-timeline-team">
                          {localized.teamName || (inc.isHome ? homeName : awayName)}
                        </small>
                      </span>
                      {isGoal && inc.homeScore !== undefined && (
                        <span className="match-timeline-score">
                          {inc.homeScore} x {inc.awayScore}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        );
      })}
    </div>
  );
}
