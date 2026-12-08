import { useEffect, useState } from 'react';
import { Bell, BellRing, X } from 'lucide-react';
import type { Incident, Match, MatchLineups, MatchStats } from '../types';
import { followPushMatch, getMatchIncidents, getMatchLineups, getMatchStatistics } from '../lib/api';
import { formatDateTime, isLive, score } from '../lib/format';
import { getPushEndpoint, loadFollowedMatches, saveFollowedMatches } from '../lib/push';
import { TeamLogo } from './ui';
import LineupComparison from './LineupComparison';
import MatchTimeline from './MatchTimeline';
import StatsDonut from './StatsDonut';

type PanelTab = 'summary' | 'incidents' | 'stats' | 'lineups';

const TABS: Array<{ key: PanelTab; label: string }> = [
  { key: 'summary', label: 'Resumo' },
  { key: 'incidents', label: 'Lances' },
  { key: 'stats', label: 'Estatísticas' },
  { key: 'lineups', label: 'Escalações' },
];

/**
 * Painel lateral de resumo do jogo (§2.2, Sofascore §8.1): ao clicar
 * numa linha, NÃO navega — abre este painel deslizante à direita
 * (520px desktop, sheet de altura total no mobile) com placar, gols
 * com minuto, abas Resumo/Lances/Estatísticas/Escalações e o rodapé
 * "Ver página completa" → /jogo/:id. H2H e momentum NÃO entram — são
 * seções com gate (§11); sem dado Sofascore, a aba nem aparece.
 *
 * O painel abre imediatamente com o que já existe (placar, times,
 * minuto) e busca incidentes/stats/lineups sob demanda; nunca bloqueia
 * a abertura por causa de um fetch. Abrir o painel NÃO muda a rota.
 */
export default function MatchSummaryPanel({ match, onClose }: { match: Match | null; onClose: () => void }) {
  const [tab, setTab] = useState<PanelTab>('summary');
  const [incidents, setIncidents] = useState<Incident[] | null>(null);
  const [stats, setStats] = useState<MatchStats | null>(null);
  const [lineups, setLineups] = useState<MatchLineups | null>(null);
  const [loading, setLoading] = useState(false);
  const [lineupSide, setLineupSide] = useState<'home' | 'away'>('home');
  const [followed, setFollowed] = useState(false);

  // Fecha com Esc; trava o scroll do fundo enquanto aberto.
  useEffect(() => {
    if (!match) return;
    setTab('summary');
    setIncidents(null);
    setStats(null);
    setLineups(null);
    setFollowed(loadFollowedMatches().includes(String(match.id)));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [match, onClose]);

  // Busca sob demanda (os mesmos endpoints do detalhe), sem bloquear
  // a abertura: cada seção mostra esqueleto até o dado chegar.
  useEffect(() => {
    if (!match) return;
    let active = true;
    setLoading(true);
    void Promise.all([
      getMatchIncidents(match.id).catch(() => [] as Incident[]),
      getMatchStatistics(match.id),
      getMatchLineups(match.id),
    ]).then(([inc, st, ln]) => {
      if (!active) return;
      setIncidents([...inc].sort((a, b) => b.time - a.time || (b.addedTime ?? 0) - (a.addedTime ?? 0)));
      setStats(st);
      setLineups(ln);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [match]);

  if (!match) return null;

  const goals = (incidents ?? []).filter((i) => i.type === 'goal');
  const live = isLive(match);

  const toggleFollow = async () => {
    const next = !followed;
    setFollowed(next);
    const list = loadFollowedMatches();
    saveFollowedMatches(next ? [...new Set([...list, String(match.id)])] : list.filter((x) => x !== String(match.id)));
    if (next) {
      try {
        const endpoint = await getPushEndpoint();
        if (endpoint) await followPushMatch(endpoint, match.id);
      } catch {
        /* salvo localmente */
      }
    }
  };

  return (
    <>
      <div className="match-panel-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="match-summary-panel" role="dialog" aria-label={`Resumo de ${match.homeTeam?.name} x ${match.awayTeam?.name}`}>
        <div className="match-panel-head">
          <div className="match-panel-title">
            <b>{match.tournament?.name || 'Futebol'}</b>
            <small>
              {match.round ? `${match.round} · ` : ''}
              {formatDateTime(match.startTimestamp)}
              {match.venue ? ` · ${match.venue}` : ''}
            </small>
          </div>
          <button type="button" className="match-panel-close" onClick={onClose} aria-label="Fechar resumo">
            <X size={17} />
          </button>
        </div>

        <div className="match-panel-score">
          <div className="match-panel-team">
            <TeamLogo name={match.homeTeam?.name ?? ''} logo={match.homeTeam?.logo} size={44} />
            <b>{match.homeTeam?.name}</b>
          </div>
          <strong>{score(match)}</strong>
          <div className="match-panel-team">
            <TeamLogo name={match.awayTeam?.name ?? ''} logo={match.awayTeam?.logo} size={44} />
            <b>{match.awayTeam?.name}</b>
          </div>
        </div>
        {goals.length > 0 && (
          <p className="match-panel-goals">
            {goals
              .map((g) => `${g.player?.name ?? ''} ${g.time}'${g.addedTime ? `+${g.addedTime}` : ''}`)
              .filter((t) => t.trim() !== "'")
              .join(' · ')}
          </p>
        )}

        <div className="match-panel-tabs" role="tablist" aria-label="Seções do resumo">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`segmented-btn ${tab === t.key ? 'active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="match-panel-body">
          {tab === 'summary' && (
            <>
              {loading ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  <div className="skeleton" style={{ height: 62 }} />
                  <div className="skeleton" style={{ height: 62 }} />
                </div>
              ) : goals.length === 0 ? (
                <p className="match-panel-empty">
                  {live || match.status === 'finished'
                    ? 'Nenhum gol registrado ainda para esta partida.'
                    : 'A partida ainda não começou — os lances aparecem aqui no apito inicial.'}
                </p>
              ) : (
                <ul className="score-row-events" style={{ margin: 0 }}>
                  {goals.map((g) => (
                    <li key={String(g.id)}>
                      <b>
                        {g.time}'{g.addedTime ? `+${g.addedTime}` : ''}
                      </b>
                      <span>
                        Gol de {g.player?.name ?? (g.isHome ? match.homeTeam?.name : match.awayTeam?.name)}
                      </span>
                      {g.homeScore !== undefined && (
                        <strong>
                          {g.homeScore} x {g.awayScore}
                        </strong>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <p className="match-panel-empty">
                {match.tournament?.name || 'Futebol'}
                {match.round ? ` · ${match.round}` : ''}
                {match.venue ? ` · ${match.venue}` : ''}
              </p>
            </>
          )}

          {tab === 'incidents' &&
            (loading || incidents === null ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <div className="skeleton" style={{ height: 62 }} />
                <div className="skeleton" style={{ height: 62 }} />
              </div>
            ) : incidents.length === 0 ? (
              <p className="match-panel-empty">Nenhum lance registrado ainda para esta partida.</p>
            ) : (
              <MatchTimeline
                incidents={incidents}
                homeName={match.homeTeam?.name ?? ''}
                awayName={match.awayTeam?.name ?? ''}
                homeScore={match.homeScore?.current}
                awayScore={match.awayScore?.current}
                live={live}
              />
            ))}

          {tab === 'stats' &&
            (loading && stats === null ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <div className="skeleton" style={{ height: 120 }} />
              </div>
            ) : stats ? (
              <StatsDonut
                stats={stats}
                homeLabel={match.homeTeam?.shortName || match.homeTeam?.name}
                awayLabel={match.awayTeam?.shortName || match.awayTeam?.name}
              />
            ) : (
              <p className="match-panel-empty">
                Estatísticas indisponíveis para esta partida. A fonte não forneceu os números — não exibimos dados que
                não existem.
              </p>
            ))}

          {tab === 'lineups' &&
            (loading && lineups === null ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <div className="skeleton" style={{ height: 120 }} />
              </div>
            ) : lineups ? (
              <LineupComparison
                homeName={match.homeTeam?.name ?? 'Mandante'}
                awayName={match.awayTeam?.name ?? 'Visitante'}
                homeLogo={match.homeTeam?.logo}
                awayLogo={match.awayTeam?.logo}
                lineups={lineups}
                side={lineupSide}
                onSideChange={setLineupSide}
              />
            ) : (
              <p className="match-panel-empty">
                Escalações indisponíveis para esta partida. Elas aparecem aqui quando forem divulgadas.
              </p>
            ))}
        </div>

        <div className="match-panel-foot">
          <a className="btn btn-primary" href={`/jogo/${encodeURIComponent(String(match.id))}`}>
            Ver página completa
          </a>
          <button type="button" className="btn btn-ghost" onClick={toggleFollow} aria-pressed={followed}>
            {followed ? <BellRing size={14} /> : <Bell size={14} />}
            {followed ? 'Acompanhando' : 'Acompanhar'}
          </button>
        </div>
      </aside>
    </>
  );
}
