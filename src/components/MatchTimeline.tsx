import { Fragment, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Incident } from '../types';
import {
  filterIncidentsByType,
  goalsMatchScore,
  periodEndScore,
  periodOfIncident,
  runningScoresAfterGoals,
  type IncidentFilter,
} from '../lib/match';
import { getLocalizedIncident } from '../utils/sportsTranslator';

/**
 * Linha do tempo de eventos da partida (Checkly + Flask): trilho de
 * 3px com nós sólidos coloridos por tipo, grupos colapsáveis por
 * período com o placar ao fim de cada grupo, filtro por tipo de
 * lance. O ícone emoji saiu do trilho — o tipo é comunicado pela
 * cor do nó + pelo texto; só o gol mantém o marcador visual (nó de
 * 16px preenchido de acento com a bola em branco).
 */

type NodeKind = 'goal' | 'yellow' | 'red' | 'sub' | 'other';

function nodeKind(type: Incident['type']): NodeKind {
  switch (type) {
    case 'goal':
      return 'goal';
    case 'yellowCard':
      return 'yellow';
    case 'redCard':
    case 'yellowRedCard':
      return 'red';
    case 'substitution':
      return 'sub';
    default:
      return 'other';
  }
}

function periodOf(inc: Incident): string {
  return periodOfIncident(inc.time);
}

export default function MatchTimeline({
  incidents,
  homeName,
  awayName,
  homeScore,
  awayScore,
  filter = 'all',
  live = false,
}: {
  incidents: Incident[];
  homeName: string;
  awayName: string;
  homeScore?: number;
  awayScore?: number;
  /** Filtro por tipo, controlado pela view (MatchEventFilter). */
  filter?: IncidentFilter;
  /** Jogo ao vivo: o lance mais recente ganha o selo "MAIS RECENTE". */
  live?: boolean;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const sorted = [...incidents]
    .filter((i) => i.type !== 'period')
    .sort((a, b) => a.time - b.time || (a.addedTime ?? 0) - (b.addedTime ?? 0));
  const filtered = filterIncidentsByType(sorted, filter);
  // Último lance da lista filtrada (ordem cronológica ascendente).
  const latestId = live && filtered.length > 0 ? String(filtered[filtered.length - 1].id) : null;

  const groups = new Map<string, Incident[]>();
  for (const inc of filtered) {
    const p = periodOf(inc);
    const list = groups.get(p) ?? [];
    list.push(inc);
    groups.set(p, list);
  }
  const order = ['1º tempo', '2º tempo', 'Prorrogação'];
  const ordered = Array.from(groups.entries()).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));

  // Placar por período, calculado dos gols reais (item 1): só vale
  // quando a contagem de gols casa com o placar — com divergência,
  // nenhum parcial é exibido (o último grupo ainda mostra o placar
  // real da partida; os anteriores ficam sem parcial, nunca com o
  // placar final repetido como se fosse o do período).
  const reconciled = goalsMatchScore(incidents, homeScore, awayScore);
  const runningById = new Map(
    runningScoresAfterGoals(incidents).map((r) => [String(r.id), `${r.home} x ${r.away}`]),
  );
  const periodScoreText = (period: string): string | null => {
    if (reconciled) {
      const [h, a] = periodEndScore(incidents, period as '1º tempo' | '2º tempo' | 'Prorrogação');
      return `${h} x ${a}`;
    }
    return null;
  };

  if (filtered.length === 0) {
    return (
      <p className="match-timeline-empty-filter">Nenhum lance deste tipo nesta partida.</p>
    );
  }

  return (
    <div className="match-timeline">
      {ordered.map(([period, list], groupIdx) => {
        const isCollapsed = Boolean(collapsed[period]);
        // Último grupo sem reconciliação: o placar real da partida.
        // Grupos anteriores sem reconciliação: sem parcial (nunca o
        // placar final repetido — era o "1º TEMPO · 3 x 2").
        const endScore =
          periodScoreText(period) ??
          (period === ordered[ordered.length - 1][0] && homeScore !== undefined
            ? `${homeScore} x ${awayScore}`
            : null);
        // Divisor de intervalo entre o 1º e o 2º tempo, com o placar do
        // intervalo calculado dos gols do 1º tempo (só quando há gols
        // registrados e a contagem casa com o placar; sem reconciliação,
        // "Intervalo" sem placar — nunca "0 X 0" inventado).
        const halftimeDivider =
          period === '2º tempo' && groupIdx > 0 && ordered[groupIdx - 1][0] === '1º tempo'
            ? (() => {
                const anyGoal = incidents.some((i) => i.type === 'goal');
                if (!anyGoal) return null;
                const htScore = reconciled ? periodScoreText('1º tempo') : null;
                return (
                  <div className="match-timeline-halftime" role="separator">
                    Intervalo{htScore ? ` · ${htScore}` : ''}
                  </div>
                );
              })()
            : null;
        return (
          <Fragment key={period}>
            {halftimeDivider}
            <section className="match-timeline-group">
            <button
              type="button"
              className="match-timeline-group-head"
              onClick={() => setCollapsed((c) => ({ ...c, [period]: !c[period] }))}
              aria-expanded={!isCollapsed}
            >
              <ChevronDown size={15} className={isCollapsed ? '' : 'open'} aria-hidden="true" />
              {period}
              {endScore ? <span className="match-timeline-group-score"> · {endScore}</span> : null}
            </button>
            {!isCollapsed && (
              <ol className="match-timeline-list">
                {list.map((inc) => {
                  const localized = getLocalizedIncident(inc, homeName, awayName);
                  const isGoal = inc.type === 'goal';
                  const isLatest = latestId !== null && String(inc.id) === latestId;
                  const itemClasses = ['match-timeline-item'];
                  if (isGoal) itemClasses.push('goal');
                  if (isLatest) itemClasses.push('latest');
                  // Selo de placar do gol: o corrido calculado (só com
                  // reconciliação) ou o da fonte, quando ela o traz.
                  const goalScore = isGoal
                    ? (reconciled
                        ? runningById.get(String(inc.id))
                        : inc.homeScore !== undefined
                          ? `${inc.homeScore} x ${inc.awayScore}`
                          : undefined)
                    : undefined;
                  return (
                    <li key={String(inc.id)} className={itemClasses.join(' ')}>
                      <b className="match-timeline-minute">
                        {inc.time}'{inc.addedTime ? `+${inc.addedTime}` : ''}
                      </b>
                      <span className={`match-timeline-node node-${nodeKind(inc.type)}`} aria-hidden="true">
                        {isGoal ? '⚽' : null}
                      </span>
                      <span className="match-timeline-text">
                        <strong>{localized.actionTitle}</strong>
                        {inc.assist1?.name && <small>Assistência: {inc.assist1.name}</small>}
                        {inc.type === 'substitution' && inc.playerOut?.name && <small>Sai: {inc.playerOut.name}</small>}
                        {localized.translatedText && <small>{localized.translatedText}</small>}
                        <small className="match-timeline-team">
                          {localized.teamName || (inc.isHome ? homeName : awayName)}
                        </small>
                        {isLatest && <span className="match-timeline-latest">Mais recente</span>}
                      </span>
                      {goalScore && <span className="match-timeline-score">{goalScore}</span>}
                    </li>
                  );
                })}
              </ol>
            )}
            </section>
          </Fragment>
        );
      })}
    </div>
  );
}
