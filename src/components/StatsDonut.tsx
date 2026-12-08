import { useState } from 'react';
import type { MatchStats } from '../types';

/**
 * Ordem das métricas por relevância de torcedor (especificação §4.4):
 * Posse primeiro, depois Finalizações e Chutes no gol, disciplina no fim.
 */
export const STAT_ROWS: Array<{ label: string; get: (s: MatchStats) => [number, number] | undefined; format?: (v: number) => string }> = [
  { label: 'Posse de bola', get: (s) => s.possession, format: (v) => `${v}%` },
  { label: 'Finalizações', get: (s) => s.shotsTotal },
  { label: 'Finalizações no gol', get: (s) => s.shotsOnTarget },
  { label: 'Grandes chances', get: (s) => s.bigChances },
  { label: 'Escanteios', get: (s) => s.corners },
  { label: 'Passes', get: (s) => s.passes },
  { label: 'Precisão de passes', get: (s) => s.passAccuracy, format: (v) => `${v}%` },
  { label: 'Faltas', get: (s) => s.fouls },
  { label: 'Cartões amarelos', get: (s) => s.yellowCards },
  { label: 'Cartões vermelhos', get: (s) => s.redCards },
];

/** Métricas do seletor do donut (Twenty): só entram as que existem em STAT_ROWS. */
export const DONUT_METRICS = [
  { key: 'shots', label: 'Finalizações', get: (s: MatchStats) => s.shotsTotal, unit: 'finalizações', format: (v: number) => String(v) },
  { key: 'possession', label: 'Posse', get: (s: MatchStats) => s.possession, unit: 'posse', format: (v: number) => `${v}%` },
  { key: 'shotsOnTarget', label: 'Chutes no gol', get: (s: MatchStats) => s.shotsOnTarget, unit: 'chutes no gol', format: (v: number) => String(v) },
] as const;

export type DonutMetricKey = (typeof DONUT_METRICS)[number]['key'];

/**
 * Donut de estatísticas (Amplitude + Twenty): total no centro +
 * legenda, com as barras comparativas abaixo, uma por métrica. O
 * seletor troca a métrica do donut (Finalizações · Posse · Chutes no
 * gol); se a métrica escolhida não tiver dado, o donut mostra o
 * estado indisponível daquela métrica (nunca 0). `stats` null é
 * tratado pelo pai (estado "Estatísticas indisponíveis").
 */
export default function StatsDonut({
  stats,
  homeLabel,
  awayLabel,
}: {
  stats: MatchStats;
  homeLabel: string;
  awayLabel: string;
}) {
  const [metricKey, setMetricKey] = useState<DonutMetricKey>('shots');
  const available = DONUT_METRICS.filter((m) => m.get(stats) !== undefined);
  const metric = available.find((m) => m.key === metricKey) ?? available[0];
  if (!metric) {
    return (
      <p className="stats-donut-unavailable">Estatísticas indisponíveis para esta partida.</p>
    );
  }
  const [homeVal, awayVal] = metric.get(stats) as [number, number];
  // Posse soma 100%; as demais somam os valores dos dois times.
  const total = metric.key === 'possession' ? '100%' : String(homeVal + awayVal);
  const R = 64;
  const C = 2 * Math.PI * R;
  const sum = homeVal + awayVal;
  const homeFrac = sum > 0 ? homeVal / sum : 0.5;
  const homeWins = homeVal > awayVal;
  const awayWins = awayVal > homeVal;

  return (
    <div className="stats-donut-block">
      <div className="segmented stats-metric-selector" role="group" aria-label="Métrica do gráfico">
        {available.map((m) => (
          <button
            key={m.key}
            type="button"
            className={`segmented-btn ${metric.key === m.key ? 'active' : ''}`}
            aria-pressed={metric.key === m.key}
            onClick={() => setMetricKey(m.key)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="stats-donut-wrap">
        <svg className="stats-donut" width="168" height="168" viewBox="0 0 168 168" role="img" aria-label={`${metric.label}: ${metric.format(homeVal)} do mandante e ${metric.format(awayVal)} do visitante, total ${total}`}>
          <circle cx="84" cy="84" r={R} fill="none" stroke="rgba(247,248,248,0.1)" strokeWidth="18" />
          <circle
            cx="84"
            cy="84"
            r={R}
            fill="none"
            stroke="#3D6EA5"
            strokeWidth="18"
            strokeDasharray={`${C} ${C}`}
            strokeDashoffset="0"
            transform="rotate(-90 84 84)"
          />
          <circle
            cx="84"
            cy="84"
            r={R}
            fill="none"
            stroke="#7A73FF"
            strokeWidth="18"
            strokeDasharray={`${C * homeFrac} ${C}`}
            strokeDashoffset="0"
            transform="rotate(-90 84 84)"
          />
        </svg>
        <span className="stats-donut-center">
          <b>{total}</b>
          <small>{metric.unit}</small>
        </span>
      </div>
      <div className="stats-donut-legend">
        <span className={homeWins ? 'stats-legend-winner' : ''}>
          <i style={{ background: '#7A73FF' }} /> {homeLabel} · <b>{metric.format(homeVal)}</b>
        </span>
        <span className={awayWins ? 'stats-legend-winner' : ''}>
          <i style={{ background: '#3D6EA5' }} /> {awayLabel} · <b>{metric.format(awayVal)}</b>
        </span>
      </div>

      <div className="stats-bars">
        {STAT_ROWS.map((row) => {
          // Linha sem dado na fonte (ex.: "Grandes chances" na ESPN) é
          // omitida — nunca renderiza 0 inventado.
          const pair = row.get(stats);
          if (!pair) return null;
          const [h, a] = pair;
          const s = h + a || 1;
          const fmt = row.format ?? ((v: number) => String(v));
          const hWins = h > a;
          const aWins = a > h;
          return (
            <div className="stat-row" key={row.label}>
              <div className="stat-label">
                <span className={`stat-value ${hWins ? 'winner' : aWins ? 'loser' : ''}`}>{fmt(h)}</span>
                <span className="stat-name">{row.label}</span>
                <span className={`stat-value ${aWins ? 'winner' : hWins ? 'loser' : ''}`}>{fmt(a)}</span>
              </div>
              <div className="stat-bar" role="img" aria-label={`${row.label}: ${fmt(h)} a ${fmt(a)}`}>
                <div style={{ width: `${(h / s) * 100}%` }} />
                <div style={{ width: `${(a / s) * 100}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <p className="stats-source">Números fornecidos pela fonte oficial da partida — nada aqui é estimado.</p>
    </div>
  );
}
