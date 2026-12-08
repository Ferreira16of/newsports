import { useState } from 'react';
import type { Incident, LineupPlayer, MatchLineups } from '../types';
import { deriveFormation, layoutPitchPlayers, playerInitials, playerPhotoUrls, surnameOf, type PitchPlayer } from '../lib/match';

/** Linhas do gramado (SVG esquemático, em azul — nunca verde). */
function PitchLines() {
  return (
    <svg className="lineup-pitch-lines" viewBox="0 0 100 68.75" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke="var(--color-border-strong)" strokeWidth="0.35">
        <rect x="1" y="1" width="98" height="66.75" />
        <line x1="1" y1="34.375" x2="99" y2="34.375" />
        <circle cx="50" cy="34.375" r="8" />
        <circle cx="50" cy="34.375" r="0.6" fill="var(--color-border-strong)" stroke="none" />
        <rect x="28" y="1" width="44" height="11" />
        <rect x="39" y="1" width="22" height="5" />
        <rect x="28" y="56.75" width="44" height="11" />
        <rect x="39" y="62.75" width="22" height="5" />
        <circle cx="50" cy="10" r="0.6" fill="var(--color-border-strong)" stroke="none" />
        <circle cx="50" cy="58.75" r="0.6" fill="var(--color-border-strong)" stroke="none" />
      </g>
    </svg>
  );
}

/**
 * Foto circular com fallback de iniciais (regra foto/iniciais,
 * §5.5.2): tenta a cadeia ESPN → Sofascore (§11.6) em ordem e cai
 * para as iniciais quando a lista esgota ou todas dão erro.
 */
function PitchAvatar({ player }: { player: LineupPlayer }) {
  const [failedIdx, setFailedIdx] = useState(0);
  const urls = playerPhotoUrls(player);
  const url = urls[failedIdx] ?? null;
  if (url) {
    return (
      <img src={url} alt={player.name} loading="lazy" onError={() => setFailedIdx((i) => i + 1)} />
    );
  }
  return (
    <span className="lineup-pitch-initials" aria-label={player.name}>
      {playerInitials(player.name)}
    </span>
  );
}

/**
 * Campo espelhado com fotos (§5.5): os dois times no mesmo campo —
 * mandante embaixo atacando para cima, visitante em cima atacando para
 * baixo. Cada jogador: foto circular + número + sobrenome; capitão
 * com "(c)"; cartão e substituição como selo sobre a foto (só com dado
 * real de incidente). Abaixo do campo: treinadores e substituições por
 * time. Lesões/suspensões e posições médias NÃO entram — sem dado.
 *
 * Retorna null quando não dá para posicionar (sem formationPlace) —
 * o chamador mostra o fallback de lista (LineupComparison).
 */
export default function LineupPitch({
  lineups,
  homeName,
  awayName,
  incidents = [],
}: {
  lineups: MatchLineups;
  homeName: string;
  awayName: string;
  incidents?: Incident[];
}) {
  const homePlaced = layoutPitchPlayers(lineups.home.starting, true);
  const awayPlaced = layoutPitchPlayers(lineups.away.starting, false);
  if (!homePlaced || !awayPlaced) return null;

  const homeFormation = lineups.home.formation || deriveFormation(lineups.home.starting);
  const awayFormation = lineups.away.formation || deriveFormation(lineups.away.starting);

  const cardOf = (name: string): 'yellow' | 'red' | null => {
    for (const inc of incidents) {
      if (inc.player?.name !== name) continue;
      if (inc.type === 'redCard' || inc.type === 'yellowRedCard') return 'red';
      if (inc.type === 'yellowCard') return 'yellow';
    }
    return null;
  };
  const wasSubstituted = (name: string): boolean =>
    incidents.some((inc) => inc.type === 'substitution' && inc.playerOut?.name === name);

  const subsOf = (isHome: boolean): Incident[] =>
    incidents.filter((inc) => inc.type === 'substitution' && inc.isHome === isHome);

  const renderPlayer = (placed: PitchPlayer, key: string) => {
    const p = placed.player;
    const card = cardOf(p.name);
    const sub = wasSubstituted(p.name);
    return (
      <span
        key={key}
        className="lineup-pitch-player"
        style={{ left: `${placed.x}%`, top: `${placed.y}%` }}
        title={`${p.name} · ${p.positionAbbr ?? p.position}${p.captain ? ' (capitão)' : ''}`}
      >
        <span className="lineup-pitch-avatar">
          <PitchAvatar player={p} />
          {p.number > 0 && <span className="lineup-pitch-number">{p.number}</span>}
          {p.rating !== undefined && (
            <span className="lineup-pitch-rating" aria-label={`Nota ${p.rating.toFixed(1)}`}>
              {p.rating.toFixed(1)}
            </span>
          )}
          {card && (
            <span className={`lineup-pitch-badge ${card}`} aria-label={card === 'yellow' ? 'Cartão amarelo' : 'Cartão vermelho'}>
              {card === 'yellow' ? '!' : '✕'}
            </span>
          )}
          {!card && sub && (
            <span className="lineup-pitch-badge sub" aria-label="Substituído">
              ⇄
            </span>
          )}
        </span>
        <span className="lineup-pitch-name">
          {surnameOf(p.name)}
          {p.captain ? ' (c)' : ''}
        </span>
      </span>
    );
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        {homeFormation && (
          <span className="lineup-pitch-formation">
            {homeName} · {homeFormation}
          </span>
        )}
        {awayFormation && (
          <span className="lineup-pitch-formation">
            {awayName} · {awayFormation}
          </span>
        )}
      </div>

      <div className="lineup-pitch" role="img" aria-label={`Escalações de ${homeName} e ${awayName} no campo`}>
        <PitchLines />
        <span className="lineup-pitch-team-label">{awayName}</span>
        <span className="lineup-pitch-team-label away">{homeName}</span>
        {awayPlaced.map((pl) => renderPlayer(pl, `a-${String(pl.player.id)}`))}
        {homePlaced.map((pl) => renderPlayer(pl, `h-${String(pl.player.id)}`))}
      </div>

      {(lineups.home.coach || lineups.away.coach) && (
        <div style={{ display: 'grid', gap: 8, marginTop: 16 }}>
          {lineups.home.coach && (
            <p className="lineup-pitch-coach" style={{ margin: 0 }}>
              <b>{homeName}</b> Técnico: {lineups.home.coach}
            </p>
          )}
          {lineups.away.coach && (
            <p className="lineup-pitch-coach" style={{ margin: 0 }}>
              <b>{awayName}</b> Técnico: {lineups.away.coach}
            </p>
          )}
        </div>
      )}

      <div className="lineup-pitch-subs">
        {([
          [homeName, subsOf(true)],
          [awayName, subsOf(false)],
        ] as Array<[string, Incident[]]>).map(([team, subs]) => (
          <div key={team} style={{ minWidth: 0 }}>
            <h4>Substituições · {team}</h4>
            {subs.length === 0 ? (
              <p className="match-panel-empty" style={{ margin: 0 }}>
                Nenhuma substituição registrada.
              </p>
            ) : (
              <ul>
                {subs.map((s) => (
                  <li key={String(s.id)}>
                    <b>
                      {s.time}'{s.addedTime ? `+${s.addedTime}` : ''}
                    </b>
                    <span>
                      Entra {s.playerIn?.name ?? '—'} · Sai {s.playerOut?.name ?? '—'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
