import type { Incident, MatchLineups } from '../types';
import LineupCard from './LineupCard';

/**
 * Confronto de escalações em largura total (faixa 2 da grade nova):
 * os 2 LineupCards lado a lado quando o container tem ≥ 640px
 * (container query em .match-lineups-band), um time por vez no
 * mobile via segmented Mandante/Visitante. A contagem de titulares
 * vive no título da seção, na view. Os incidentes descem para os
 * cards dividirem o banco (quem entrou em campo x quem ficou).
 */
export default function LineupComparison({
  homeName,
  awayName,
  homeLogo,
  awayLogo,
  lineups,
  side,
  onSideChange,
  incidents = [],
}: {
  homeName: string;
  awayName: string;
  homeLogo?: string;
  awayLogo?: string;
  lineups: MatchLineups;
  side: 'home' | 'away';
  onSideChange: (side: 'home' | 'away') => void;
  incidents?: Incident[];
}) {
  return (
    <>
      <div className="segmented lineup-toggle" role="group" aria-label="Escolher time">
        <button
          type="button"
          className={`segmented-btn ${side === 'home' ? 'active' : ''}`}
          aria-pressed={side === 'home'}
          onClick={() => onSideChange('home')}
        >
          Mandante
        </button>
        <button
          type="button"
          className={`segmented-btn ${side === 'away' ? 'active' : ''}`}
          aria-pressed={side === 'away'}
          onClick={() => onSideChange('away')}
        >
          Visitante
        </button>
      </div>
      <div className={`lineup-cards ${side === 'home' ? 'show-home' : 'show-away'}`}>
        <div className="lineup-side home">
          <LineupCard title={homeName} logo={homeLogo} side={lineups.home} incidents={incidents} isHome />
        </div>
        <div className="lineup-side away">
          <LineupCard title={awayName} logo={awayLogo} side={lineups.away} incidents={incidents} isHome={false} />
        </div>
      </div>
    </>
  );
}
