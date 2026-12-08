import { useMemo, useState } from 'react';
import { ArrowRight, Trophy } from 'lucide-react';
import type { Match } from '../types';
import { competitionColor, Empty } from './ui';
import ScoreRow from './ScoreRow';

type Segment = 'live' | 'today' | 'tomorrow';

const SEGMENTS: Array<{ key: Segment; label: string }> = [
  { key: 'live', label: 'Ao vivo' },
  { key: 'today', label: 'Hoje' },
  { key: 'tomorrow', label: 'Amanhã' },
];

/**
 * Hub de placares da home: o placar é o conteúdo principal.
 * Segmented Ao vivo/Hoje/Amanhã + grupos por competição com linhas
 * densas expansíveis. Sem jogos ao vivo, mostra os de hoje.
 */
export default function LiveHub({
  live,
  today,
  tomorrow,
  loading,
}: {
  live: Match[];
  today: Match[];
  tomorrow: Match[];
  loading: boolean;
}) {
  const [segment, setSegment] = useState<Segment>(live.length > 0 ? 'live' : 'today');

  const matches = segment === 'live' ? live : segment === 'today' ? today : tomorrow;

  const grouped = useMemo(() => {
    const groups = new Map<string, Match[]>();
    for (const m of matches) {
      const name = m.tournament?.name || 'Outras';
      const list = groups.get(name) ?? [];
      list.push(m);
      groups.set(name, list);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  }, [matches]);

  // Até 8 jogos no hub (era 5): corta por grupo, mantendo a ordem.
  const visibleGroups = useMemo(() => {
    const out: Array<[string, Match[]]> = [];
    let taken = 0;
    for (const [name, list] of grouped) {
      if (taken >= 8) break;
      const slice = list.slice(0, 8 - taken);
      if (slice.length > 0) out.push([name, slice]);
      taken += slice.length;
    }
    return out;
  }, [grouped]);

  return (
    <section className="live-hub" aria-label="Placares">
      <div className="live-hub-head">
        <div className="segmented" role="group" aria-label="Período dos placares">
          {SEGMENTS.map((s) => (
            <button
              key={s.key}
              type="button"
              className={`segmented-btn ${segment === s.key ? 'active' : ''}`}
              onClick={() => setSegment(s.key)}
              aria-pressed={segment === s.key}
            >
              {s.label}
              {s.key === 'live' && live.length > 0 && <span className="segmented-count">{live.length}</span>}
            </button>
          ))}
        </div>
        <span className="live-hub-count">
          {loading
            ? 'Carregando…'
            : segment === 'live'
              ? `${live.length} ${live.length === 1 ? 'jogo ao vivo' : 'jogos ao vivo'}`
              : `${matches.length} ${matches.length === 1 ? 'jogo' : 'jogos'}`}
        </span>
      </div>

      {loading ? (
        <div className="live-hub-loading">
          <div className="skeleton" style={{ height: 62 }} />
          <div className="skeleton" style={{ height: 62 }} />
          <div className="skeleton" style={{ height: 62 }} />
        </div>
      ) : matches.length === 0 ? (
        <Empty
          title={segment === 'live' ? 'Sem partidas ao vivo neste momento' : 'Nenhum jogo neste dia'}
          action={
            <a className="btn btn-primary" href="/calendario">
              Ver o calendário
            </a>
          }
        >
          O placar volta a se mexer assim que a próxima partida começar.
        </Empty>
      ) : (
        <div className="live-hub-groups">
          {visibleGroups.map(([name, list]) => (
            <section
              className="live-group"
              key={name}
              style={{ '--group-color': competitionColor(name) } as React.CSSProperties}
            >
              <h3>
                <Trophy size={15} /> {name}
                <small>
                  {list.length} {list.length === 1 ? 'jogo' : 'jogos'}
                </small>
              </h3>
              {list.map((m) => (
                <ScoreRow key={String(m.id)} match={m} />
              ))}
            </section>
          ))}
        </div>
      )}

      <a className="text-link live-hub-more" href="/ao-vivo">
        Todos os placares <ArrowRight size={13} />
      </a>
    </section>
  );
}
