import type { SofaStatGroup } from '../lib/sofascore';

/**
 * Cartões por grupo do Sofascore (§5.4, §11.6): os 7 grupos
 * (MATCH OVERVIEW, SHOTS, ATTACK, PASSES, DUELS, DEFENDING,
 * GOALKEEPING) em 2 colunas, linhas número — métrica — número com
 * barra dupla (mesma linguagem das barras do StatsDonut). Desde a
 * rodada 3 estes cartões são a apresentação ÚNICA das estatísticas
 * na página de detalhe do jogo — a rosca antiga duplicava o mesmo
 * dado e foi removida de lá (o StatsDonut continua no painel
 * lateral, MatchSummaryPanel). Sem Sofascore, os grupos vêm da ESPN
 * via espnStatsToGroups; sem grupo nenhum, o componente nem é
 * montado. Nomes conhecidos são traduzidos; nomes novos aparecem no
 * original (nunca inventados). A ESPN não tem "big chances" nem xG
 * — essas linhas só aparecem quando o Sofascore as traz.
 */
const GROUP_LABELS: Record<string, string> = {
  'match overview': 'Resumo da partida',
  shots: 'Finalizações',
  attack: 'Ataque',
  passes: 'Passes',
  duels: 'Duelos',
  defending: 'Defesa',
  goalkeeping: 'Goleiro',
};

const ITEM_LABELS: Record<string, string> = {
  'ball possession': 'Posse de bola',
  'expected goals (xg)': 'Gols esperados (xG)',
  'big chances': 'Grandes chances',
  'total shots': 'Finalizações',
  'shots on target': 'Finalizações no gol',
  'shots off target': 'Finalizações para fora',
  'blocked shots': 'Finalizações bloqueadas',
  'shots inside box': 'Finalizações dentro da área',
  'shots outside box': 'Finalizações fora da área',
  'hit woodwork': 'Na trave',
  'corner kicks': 'Escanteios',
  corners: 'Escanteios',
  offsides: 'Impedimentos',
  fouls: 'Faltas',
  'yellow cards': 'Cartões amarelos',
  'red cards': 'Cartões vermelhos',
  passes: 'Passes',
  'accurate passes': 'Passes certos',
  'passes in own half': 'Passes no próprio campo',
  'passes in opposition half': 'Passes no campo adversário',
  'long balls': 'Bolas longas',
  crosses: 'Cruzamentos',
  'duels won': 'Duelos vencidos',
  duels: 'Duelos',
  'aerial duels won': 'Duelos aéreos vencidos',
  tackles: 'Desarmes',
  interceptions: 'Interceptações',
  clearances: 'Afastamentos',
  saves: 'Defesas',
  'goals prevented': 'Gols evitados',
  'goalkeeper saves': 'Defesas do goleiro',
  dribbles: 'Dribles',
  'successful dribbles': 'Dribles certos',
  'throw-ins': 'Laterais',
  'goal kicks': 'Tiros de meta',
  'free kicks': 'Faltas cobradas',
  'ball recoveries': 'Recuperações de bola',
  'possession lost': 'Posses perdidas',
  'counter attacks': 'Contra-ataques',
};

function groupLabel(name: string): string {
  return GROUP_LABELS[name.toLowerCase()] ?? name;
}

function itemLabel(name: string): string {
  return ITEM_LABELS[name.toLowerCase()] ?? name;
}

function formatValue(name: string, v: number): string {
  const lower = name.toLowerCase();
  if (lower.includes('possession') || lower.includes('accurate passes')) return `${v}%`;
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(2).replace(/\.?0+$/, '');
}

export default function MatchStatsGroups({
  groups,
  homeLabel,
  awayLabel,
}: {
  groups: SofaStatGroup[];
  homeLabel: string;
  awayLabel: string;
}) {
  if (groups.length === 0) return null;
  return (
    <div className="stats-groups" aria-label="Estatísticas por grupo">
      {groups.map((g) => (
        <article key={g.groupName} className="stats-group-card">
          <h4>{groupLabel(g.groupName)}</h4>
          <div className="stats-group-head">
            <span>{homeLabel}</span>
            <span>{awayLabel}</span>
          </div>
          <div className="stats-bars">
            {g.items.map((it) => {
              const s = it.home + it.away || 1;
              const hWins = it.home > it.away;
              const aWins = it.away > it.home;
              return (
                <div className="stat-row" key={it.name}>
                  <div className="stat-label">
                    <span className={`stat-value ${hWins ? 'winner' : aWins ? 'loser' : ''}`}>
                      {formatValue(it.name, it.home)}
                    </span>
                    <span className="stat-name">{itemLabel(it.name)}</span>
                    <span className={`stat-value ${aWins ? 'winner' : hWins ? 'loser' : ''}`}>
                      {formatValue(it.name, it.away)}
                    </span>
                  </div>
                  <div
                    className="stat-bar"
                    role="img"
                    aria-label={`${itemLabel(it.name)}: ${formatValue(it.name, it.home)} a ${formatValue(it.name, it.away)}`}
                  >
                    <div style={{ width: `${(it.home / s) * 100}%` }} />
                    <div style={{ width: `${(it.away / s) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      ))}
    </div>
  );
}
