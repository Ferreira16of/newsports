import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart2,
  Bell,
  BellRing,
  ChevronLeft,
  MapPin,
  RefreshCw,
  Trophy,
  Users,
} from 'lucide-react';
import type { Incident, Match, MatchLineups, MatchStats } from '../types';
import { followPushMatch, getMatch, getMatchIncidents, getMatchLineups, getMatchStatistics, errorMessage } from '../lib/api';
import { formatDateTime, isFinished, isLive, isScheduled, score, statusLabel } from '../lib/format';
import { getPushEndpoint, loadFollowedMatches, saveFollowedMatches } from '../lib/push';
import { getLocalizedIncident } from '../utils/sportsTranslator';
import { Empty, TeamLogo } from '../components/ui';

type Tab = 'incidents' | 'stats' | 'lineups';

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

const STAT_ROWS: Array<{ label: string; get: (s: MatchStats) => [number, number]; format?: (v: number) => string }> = [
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

function LineupCard({ title, side }: { title: string; side: MatchLineups['home'] }) {
  return (
    <div className="lineup-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingBottom: 12, borderBottom: '1px solid var(--color-line)' }}>
        <div>
          <h3>{title}</h3>
          {side.coach && <small style={{ color: 'var(--color-secondary)', fontSize: 11 }}>Técnico: {side.coach}</small>}
        </div>
        {side.formation && <span className="formation">{side.formation}</span>}
      </div>
      <div style={{ marginTop: 14 }}>
        <small style={{ color: 'var(--color-secondary)', fontSize: 10, fontWeight: 800, letterSpacing: '0.1em' }}>TITULARES</small>
        {side.starting.map((p) => (
          <div className="lineup-player" key={String(p.id)}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span className="num">{p.number || '–'}</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {p.name} {p.captain ? '(C)' : ''}
              </span>
            </span>
            <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
              <span className="pos">{p.position}</span>
              {p.rating ? <span className="rating">{p.rating.toFixed(1)}</span> : null}
            </span>
          </div>
        ))}
      </div>
      {side.bench.length > 0 && (
        <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--color-line)' }}>
          <small style={{ color: 'var(--color-secondary)', fontSize: 10, fontWeight: 800, letterSpacing: '0.1em' }}>BANCO DE RESERVAS</small>
          <div className="bench-chips" style={{ marginTop: 8 }}>
            {side.bench.map((b) => (
              <span key={String(b.id)}>
                {b.number ? `${b.number}. ` : ''}
                {b.name}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MatchDetailView({ id }: { id: string }) {
  const [match, setMatch] = useState<Match | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [stats, setStats] = useState<MatchStats | null>(null);
  const [lineups, setLineups] = useState<MatchLineups | null>(null);
  const [tab, setTab] = useState<Tab>('incidents');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [followed, setFollowed] = useState(() => loadFollowedMatches().includes(id));
  const [followMsg, setFollowMsg] = useState('');

  const fetchData = async () => {
    try {
      const [m, inc] = await Promise.all([
        getMatch(id),
        getMatchIncidents(id).catch(() => [] as Incident[]),
      ]);
      setMatch(m);
      setIncidents(inc);
      setError('');
      const [st, ln] = await Promise.all([
        getMatchStatistics(id),
        getMatchLineups(id),
      ]);
      setStats(st);
      setLineups(ln);
    } catch (e) {
      setError(errorMessage(e, 'Não conseguimos carregar esta partida.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void fetchData();
    const timer = window.setInterval(fetchData, 15000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const toggleFollow = async () => {
    const next = !followed;
    setFollowed(next);
    const list = loadFollowedMatches();
    const updated = next ? [...new Set([...list, id])] : list.filter((x) => x !== id);
    saveFollowedMatches(updated);
    if (next) {
      try {
        const endpoint = await getPushEndpoint();
        if (endpoint) {
          await followPushMatch(endpoint, id);
          setFollowMsg('Você receberá notificações desta partida.');
        } else {
          setFollowMsg('Partida salva. Ative as notificações em Meus times para receber alertas de gols.');
        }
      } catch {
        setFollowMsg('Partida salva neste aparelho. Não foi possível registrar o alerta push agora.');
      }
    } else {
      setFollowMsg('Você deixou de acompanhar esta partida.');
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div className="skeleton" style={{ height: 300, marginBottom: 18 }} />
        <div className="skeleton" style={{ height: 220 }} />
      </div>
    );
  }

  if (!match) {
    return (
      <div style={{ maxWidth: 560, margin: '40px auto' }}>
        <Empty
          title="Não conseguimos carregar esta partida"
          action={
            <a className="btn btn-primary" href="/ao-vivo">
              Voltar para Ao vivo
            </a>
          }
        >
          {error || 'Partida não encontrada.'}
        </Empty>
      </div>
    );
  }

  const live = isLive(match);
  const sortedIncidents = [...incidents].sort((a, b) => b.time - a.time || (b.addedTime ?? 0) - (a.addedTime ?? 0));

  return (
    <div style={{ maxWidth: 960, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <a className="text-link" href="/ao-vivo">
          <ChevronLeft size={15} /> Voltar para Ao vivo
        </a>
        <button
          className="btn btn-ghost"
          onClick={() => {
            setRefreshing(true);
            void fetchData();
          }}
          type="button"
        >
          <RefreshCw size={14} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
          Atualizar
        </button>
      </div>

      <section className="match-hero">
        <span className="eyebrow" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Trophy size={13} /> {match.tournament?.name || 'Futebol'}
          {match.round ? ` · ${match.round}` : ''}
        </span>
        <div style={{ marginTop: 14 }}>
          <span className={`match-minute ${live ? '' : 'not-live'}`}>
            {live && <i aria-hidden="true" />}
            {statusLabel(match)}
          </span>
        </div>

        <div className="match-hero-score">
          <div>
            <span className="crest">
              <TeamLogo name={match.homeTeam?.name ?? ''} logo={match.homeTeam?.logo} size={76} />
            </span>
            <h2>{match.homeTeam?.name}</h2>
            <small style={{ color: 'var(--color-muted)', fontSize: 11 }}>Mandante</small>
          </div>
          {isScheduled(match) ? (
            <strong style={{ fontSize: 'clamp(28px, 6vw, 48px)' }}>VS</strong>
          ) : (
            <strong>{score(match)}</strong>
          )}
          <div>
            <span className="crest">
              <TeamLogo name={match.awayTeam?.name ?? ''} logo={match.awayTeam?.logo} size={76} />
            </span>
            <h2>{match.awayTeam?.name}</h2>
            <small style={{ color: 'var(--color-muted)', fontSize: 11 }}>Visitante</small>
          </div>
        </div>

        <p className="hero-meta">
          {formatDateTime(match.startTimestamp)}
          {match.venue ? (
            <>
              {' · '}
              <MapPin size={12} style={{ verticalAlign: -1 }} /> {match.venue}
            </>
          ) : null}
        </p>

        <div style={{ marginTop: 20 }}>
          <button className={`btn ${followed ? 'btn-primary' : 'btn-ghost'}`} onClick={toggleFollow} type="button">
            {followed ? <BellRing size={15} /> : <Bell size={15} />}
            {followed ? 'Acompanhando' : 'Acompanhar partida'}
          </button>
          {followMsg && (
            <p style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 10 }} role="status">
              {followMsg}
            </p>
          )}
        </div>
        {isFinished(match) && <p style={{ color: 'var(--color-muted)', fontSize: 12, marginTop: 12 }}>Partida encerrada.</p>}
      </section>

      <div className="tabs" style={{ marginTop: 28 }} role="tablist" aria-label="Detalhes da partida">
        <button className={`tab ${tab === 'incidents' ? 'active' : ''}`} onClick={() => setTab('incidents')} role="tab" aria-selected={tab === 'incidents'} type="button">
          <Activity size={14} /> Eventos ({incidents.length})
        </button>
        <button className={`tab ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')} role="tab" aria-selected={tab === 'stats'} type="button">
          <BarChart2 size={14} /> Estatísticas
        </button>
        <button className={`tab ${tab === 'lineups' ? 'active' : ''}`} onClick={() => setTab('lineups')} role="tab" aria-selected={tab === 'lineups'} type="button">
          <Users size={14} /> Escalações
        </button>
      </div>

      <section className="content-section" style={{ paddingTop: 24 }}>
        {tab === 'incidents' && (
          <div className="incident-list">
            {sortedIncidents.length === 0 ? (
              <Empty
                title="Nenhum lance registrado ainda"
                action={
                  <button
                    className="btn btn-ghost"
                    type="button"
                    onClick={() => {
                      setRefreshing(true);
                      void fetchData();
                    }}
                  >
                    <RefreshCw size={14} /> Atualizar
                  </button>
                }
              >
                Os eventos desta partida aparecerão aqui quando estiverem disponíveis na fonte.
              </Empty>
            ) : (
              sortedIncidents.map((inc) => {
                const localized = getLocalizedIncident(inc, match.homeTeam?.name ?? '', match.awayTeam?.name ?? '');
                const isGoal = inc.type === 'goal';
                return (
                  <article className={`incident ${isGoal ? 'goal' : ''}`} key={String(inc.id)}>
                    <b>
                      {inc.time}'
                      {inc.addedTime ? `+${inc.addedTime}` : ''}
                    </b>
                    <span className="incident-icon" aria-hidden="true">
                      {incidentIcon(inc.type)}
                    </span>
                    <div>
                      <p>
                        <strong>{localized.actionTitle}</strong>
                      </p>
                      {inc.assist1?.name && <small>Assistência: {inc.assist1.name}</small>}
                      {inc.type === 'substitution' && inc.playerOut?.name && <small>Sai: {inc.playerOut.name}</small>}
                      {localized.translatedText && <small>{localized.translatedText}</small>}
                      <small>{localized.teamName || (inc.isHome ? match.homeTeam?.name : match.awayTeam?.name)}</small>
                    </div>
                    {isGoal && inc.homeScore !== undefined && (
                      <span className="incident-score">
                        {inc.homeScore} x {inc.awayScore}
                      </span>
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}

        {tab === 'stats' &&
          (stats ? (
            <div style={{ maxWidth: 720 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, textTransform: 'uppercase', marginBottom: 20 }}>
                <span>{match.homeTeam?.shortName || match.homeTeam?.name}</span>
                <span style={{ color: 'var(--color-secondary)' }}>Estatísticas</span>
                <span>{match.awayTeam?.shortName || match.awayTeam?.name}</span>
              </div>
              {STAT_ROWS.map((row) => {
                const [h, a] = row.get(stats);
                const total = h + a || 1;
                const fmt = row.format ?? ((v: number) => String(v));
                return (
                  <div className="stat-row" key={row.label}>
                    <div className="stat-label">
                      <span>{fmt(h)}</span>
                      <span>{row.label}</span>
                      <span>{fmt(a)}</span>
                    </div>
                    <div className="stat-bar">
                      <div style={{ width: `${(h / total) * 100}%` }} />
                      <div style={{ width: `${(a / total) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <Empty
              title="Estatísticas indisponíveis"
              action={
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={() => {
                    setRefreshing(true);
                    void fetchData();
                  }}
                >
                  <RefreshCw size={14} /> Tentar novamente
                </button>
              }
            >
              A fonte não forneceu estatísticas para esta partida. Não exibimos números que não existem.
            </Empty>
          ))}

        {tab === 'lineups' &&
          (lineups ? (
            <div className="lineup-grid">
              <LineupCard title={match.homeTeam?.name ?? 'Mandante'} side={lineups.home} />
              <LineupCard title={match.awayTeam?.name ?? 'Visitante'} side={lineups.away} />
            </div>
          ) : (
            <Empty
              title="Escalações indisponíveis"
              action={
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={() => {
                    setRefreshing(true);
                    void fetchData();
                  }}
                >
                  <RefreshCw size={14} /> Tentar novamente
                </button>
              }
            >
              A fonte não forneceu as escalações desta partida. Elas aparecem aqui quando forem divulgadas.
            </Empty>
          ))}
      </section>
    </div>
  );
}
