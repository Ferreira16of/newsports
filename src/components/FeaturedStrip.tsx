import type { Match } from '../types';
import { formatTime, isLive } from '../lib/format';
import { TeamLogo } from './ui';

/**
 * Faixa superior fina de jogos em destaque (§2, Sofascore): carrossel
 * horizontal fino — hora ou "FT", escudos pequenos, placar. Ao vivo
 * primeiro; sem ao vivo, os próximos jogos de hoje. Tocar abre o
 * `MatchSummaryPanel`. É uma faixa fina, não um segundo hub.
 */
export default function FeaturedStrip({
  matches,
  onOpen,
}: {
  matches: Match[];
  onOpen: (match: Match) => void;
}) {
  if (matches.length === 0) return null;
  return (
    <div className="featured-strip" aria-label="Jogos em destaque">
      {matches.map((m) => {
        const live = isLive(m);
        const finished = m.status === 'finished';
        return (
          <button
            key={String(m.id)}
            type="button"
            className="featured-strip-item"
            onClick={() => onOpen(m)}
            aria-label={`${m.homeTeam?.name} ${live || finished ? `${m.homeScore?.current ?? '–'} x ${m.awayScore?.current ?? '–'}` : `às ${formatTime(m.startTimestamp)}`} ${m.awayTeam?.name}`}
          >
            <span className={`featured-time ${live ? 'live' : ''}`}>
              {live ? `${typeof m.minute === 'string' ? m.minute : m.minute ? `${m.minute}'` : 'AO VIVO'}` : finished ? 'Fim' : formatTime(m.startTimestamp)}
            </span>
            <span className="featured-teams">
              <span className="featured-team">
                <TeamLogo name={m.homeTeam?.name ?? ''} logo={m.homeTeam?.logo} size={18} />
                <b>{m.homeTeam?.name}</b>
              </span>
              <span className="featured-team">
                <TeamLogo name={m.awayTeam?.name ?? ''} logo={m.awayTeam?.logo} size={18} />
                <b>{m.awayTeam?.name}</b>
              </span>
            </span>
            <span className={`featured-score ${live ? 'live' : ''}`}>
              {live || finished ? `${m.homeScore?.current ?? '–'} - ${m.awayScore?.current ?? '–'}` : '–'}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Ordem do carrossel: ao vivo primeiro (por minuto), depois os próximos de hoje por hora. */
export function buildFeaturedStrip(live: Match[], today: Match[], limit = 12): Match[] {
  const seen = new Set<string>();
  const out: Match[] = [];
  const liveSorted = [...live].sort((a, b) => (b.minute ? Number(b.minute) || 0 : 0) - (a.minute ? Number(a.minute) || 0 : 0));
  for (const m of liveSorted) {
    if (seen.has(String(m.id))) continue;
    seen.add(String(m.id));
    out.push(m);
  }
  const upcoming = [...today]
    .filter((m) => m.status === 'notstarted' || m.status === 'scheduled')
    .sort((a, b) => a.startTimestamp - b.startTimestamp);
  for (const m of upcoming) {
    if (seen.has(String(m.id))) continue;
    seen.add(String(m.id));
    out.push(m);
  }
  return out.slice(0, limit);
}
