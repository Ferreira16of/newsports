import type { MatchStats } from '../types';

export const STAT_ROWS: Array<{ label: string; get: (s: MatchStats) => [number, number] | undefined; format?: (v: number) => string }> = [
  { label: 'Posse de bola', get: (s) => s.possession, format: (v) => `${v}%` },
  { label: 'Finalizações', get: (s) => s.shotsTotal },
  { label: 'Finalizações no gol', get: (s) => s.shotsOnTarget },
  { label: 'Grandes chances', get: (s) => s.bigChances },
  { label: 'Escanteios', get: (s) => s.corners },
  { label: 'Faltas', get: (s) => s.fouls },
  { label: 'Cartões amarelos', get: (s) => s.yellowCards },
  { label: 'Cartões vermelhos', get: (s) => s.redCards },
  { label: 'Passes', get: (s) => s.passes },
  { label: 'Precisão de passes', get: (s) => s.passAccuracy, format: (v) => `${v}%` },
];

/**
 * Donut de estatísticas (Amplitude): total no centro + legenda, com
 * as barras comparativas abaixo, uma por métrica. `stats` null é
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
  const [homeShots, awayShots] = stats.shotsTotal;
  const total = homeShots + awayShots;
  const R = 52;
  const C = 2 * Math.PI * R;
  const homeFrac = total > 0 ? homeShots / total : 0.5;

  return (
    <div className="stats-donut-block">
      <div className="stats-donut-wrap">
        <svg className="stats-donut" width="140" height="140" viewBox="0 0 140 140" role="img" aria-label={`Finalizações: ${homeShots} do mandante e ${awayShots} do visitante, total ${total}`}>
          <circle cx="70" cy="70" r={R} fill="none" stroke="rgba(247,248,248,0.1)" strokeWidth="16" />
          <circle
            cx="70"
            cy="70"
            r={R}
            fill="none"
            stroke="#3D6EA5"
            strokeWidth="16"
            strokeDasharray={`${C} ${C}`}
            strokeDashoffset="0"
            transform="rotate(-90 70 70)"
          />
          <circle
            cx="70"
            cy="70"
            r={R}
            fill="none"
            stroke="#7A73FF"
            strokeWidth="16"
            strokeDasharray={`${C * homeFrac} ${C}`}
            strokeDashoffset="0"
            transform="rotate(-90 70 70)"
          />
        </svg>
        <span className="stats-donut-center">
          <b>{total}</b>
          <small>finalizações</small>
        </span>
      </div>
      <div className="stats-donut-legend">
        <span>
          <i style={{ background: '#7A73FF' }} /> {homeLabel} · {homeShots}
        </span>
        <span>
          <i style={{ background: '#3D6EA5' }} /> {awayLabel} · {awayShots}
        </span>
      </div>

      <div className="stats-bars">
        {STAT_ROWS.map((row) => {
          // Linha sem dado na fonte (ex.: "Grandes chances" na ESPN) é
          // omitida — nunca renderiza 0 inventado.
          const pair = row.get(stats);
          if (!pair) return null;
          const [h, a] = pair;
          const sum = h + a || 1;
          const fmt = row.format ?? ((v: number) => String(v));
          return (
            <div className="stat-row" key={row.label}>
              <div className="stat-label">
                <span>{fmt(h)}</span>
                <span>{row.label}</span>
                <span>{fmt(a)}</span>
              </div>
              <div className="stat-bar" role="img" aria-label={`${row.label}: ${fmt(h)} a ${fmt(a)}`}>
                <div style={{ width: `${(h / sum) * 100}%` }} />
                <div style={{ width: `${(a / sum) * 100}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <p className="stats-source">Números fornecidos pela fonte oficial da partida — nada aqui é estimado.</p>
    </div>
  );
}
