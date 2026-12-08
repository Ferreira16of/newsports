import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart2,
  Bell,
  BellRing,
  CalendarDays,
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
import EmptyState from '../components/EmptyState';
import { useDarkPage } from '../components/useDarkPage';

type Tab = 'incidents' | 'stats' | 'lineups';

/** Escudo do time: logo real da fonte ou iniciais sobre azul — nunca imagem inventada. */
function TeamBadge({ name, logo, size = 76 }: { name: string; logo?: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  if (logo) {
    return (
      <img
        src={logo}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        style={{ width: size, height: size, objectFit: 'contain' }}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    );
  }
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-[#635BFF] font-sans font-black text-white"
      style={{ width: size, height: size, fontSize: Math.max(9, size / 3) }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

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
    <div className="rounded-lg border border-white/10 bg-[#0C2E4E] p-5 transition-colors hover:border-[#7A73FF]/50">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <h3 className="font-sans text-base font-extrabold uppercase text-[#F7F8F8]">{title}</h3>
          {side.coach && <small className="text-[11px] text-[#8A8F98]">Técnico: {side.coach}</small>}
        </div>
        {side.formation && (
          <span className="inline-block bg-[#0A1E33] px-2 py-1 font-mono text-[11px] font-extrabold text-[#9ECBFF]">
            {side.formation}
          </span>
        )}
      </div>
      <div className="mt-4">
        <small className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#8A8F98]">Titulares</small>
        {side.starting.map((p) => (
          <div
            key={String(p.id)}
            className="flex items-center justify-between gap-2 border-b border-white/10 py-2 text-[13px] text-[#F7F8F8] last:border-b-0"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="w-[22px] shrink-0 font-mono font-bold text-[#8A8F98]">{p.number || '–'}</span>
              <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                {p.name} {p.captain ? '(C)' : ''}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <span className="bg-[#0A1E33] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8A8F98]">{p.position}</span>
              {p.rating ? <span className="font-mono text-[11px] font-extrabold text-[#9ECBFF]">{p.rating.toFixed(1)}</span> : null}
            </span>
          </div>
        ))}
      </div>
      {side.bench.length > 0 && (
        <div className="mt-4 border-t border-white/10 pt-3">
          <small className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#8A8F98]">Banco de reservas</small>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {side.bench.map((b) => (
              <span key={String(b.id)} className="border border-white/10 bg-[#0A1E33] px-2 py-1 text-[11px] text-[#D0D6E0]">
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
  useDarkPage();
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
  const [lastUpdated, setLastUpdated] = useState('');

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
      setLastUpdated(
        new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      );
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
      <div className="mx-auto max-w-[960px]">
        <div className="mb-4 h-[300px] animate-pulse rounded-lg bg-[#0D1738]" aria-hidden="true" />
        <div className="h-[220px] animate-pulse rounded-lg bg-[#0D1738]" aria-hidden="true" />
        <p className="mt-4 text-center text-[12px] text-[#8A8F98]">Carregando os dados da partida…</p>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="mx-auto my-10 max-w-[560px]">
        <EmptyState
          title="Não conseguimos carregar esta partida"
          action={
            <a
              className="inline-flex items-center gap-2 bg-[#635BFF] px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#7A73FF]"
              href="/ao-vivo"
            >
              Voltar para Ao vivo
            </a>
          }
        >
          {error || 'Partida não encontrada.'}
        </EmptyState>
      </div>
    );
  }

  const live = isLive(match);
  const sortedIncidents = [...incidents].sort((a, b) => b.time - a.time || (b.addedTime ?? 0) - (a.addedTime ?? 0));

  return (
    <div className="mx-auto max-w-[960px] text-[#F7F8F8]">
      <div className="flex items-center justify-between gap-3">
        <a
          className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-[#7A73FF] transition-colors hover:text-[#9ECBFF]"
          href="/ao-vivo"
        >
          <ChevronLeft size={15} /> Voltar para Ao vivo
        </a>
        <button
          className="inline-flex items-center gap-2 border border-white/20 bg-transparent px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#F7F8F8] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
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

      {/* Match center — widget de placar no azul profundo (Sentry/PostHog) */}
      <section className="mt-5 rounded-xl border border-white/10 bg-[#0D1738] px-6 py-9 text-center shadow-[0_18px_40px_rgba(0,0,0,0.35)] [border-top:4px_solid_#635BFF]">
        <span className="inline-flex items-center justify-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#9ECBFF]">
          <Trophy size={13} /> {match.tournament?.name || 'Futebol'}
          {match.round ? ` · ${match.round}` : ''}
        </span>
        <div className="mt-4">
          <span
            className={`inline-flex items-center gap-2 border px-3.5 py-1.5 font-mono text-[15px] font-extrabold tracking-[0.06em] ${
              live
                ? 'border-[#ff453a]/40 bg-[#ff453a]/15 text-[#ff453a]'
                : 'border-white/15 bg-[#0C2E4E] text-[#D0D6E0]'
            }`}
          >
            {live && (
              <i className="h-2 w-2 animate-pulse rounded-full bg-[#ff453a] shadow-[0_0_10px_#ff453a]" aria-hidden="true" />
            )}
            {statusLabel(match)}
          </span>
        </div>

        <div className="mx-auto mt-7 grid max-w-[850px] grid-cols-[1fr_auto_1fr] items-center gap-5">
          <div className="flex min-w-0 flex-col items-center gap-3">
            <TeamBadge name={match.homeTeam?.name ?? ''} logo={match.homeTeam?.logo} size={76} />
            <h2 className="m-0 font-sans text-[22px] font-extrabold uppercase leading-tight text-white">
              {match.homeTeam?.name}
            </h2>
            <small className="text-[11px] text-[#8A8F98]">Mandante</small>
          </div>
          {isScheduled(match) ? (
            <strong className="font-mono text-[clamp(28px,6vw,48px)] font-black text-[#D0D6E0]">VS</strong>
          ) : (
            <strong className="whitespace-nowrap font-mono text-[clamp(56px,10vw,96px)] font-black leading-none text-white">
              {score(match)}
            </strong>
          )}
          <div className="flex min-w-0 flex-col items-center gap-3">
            <TeamBadge name={match.awayTeam?.name ?? ''} logo={match.awayTeam?.logo} size={76} />
            <h2 className="m-0 font-sans text-[22px] font-extrabold uppercase leading-tight text-white">
              {match.awayTeam?.name}
            </h2>
            <small className="text-[11px] text-[#8A8F98]">Visitante</small>
          </div>
        </div>

        <p className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[12px] text-[#8A8F98]">
          {formatDateTime(match.startTimestamp)}
          {match.venue ? (
            <>
              {' · '}
              <MapPin size={12} style={{ verticalAlign: -1 }} /> {match.venue}
            </>
          ) : null}
        </p>

        <div className="mt-5">
          <button
            className={`inline-flex items-center gap-2 px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] transition-all hover:-translate-y-px ${
              followed
                ? 'bg-[#635BFF] text-white hover:bg-[#7A73FF]'
                : 'border border-white/20 text-[#F7F8F8] hover:border-[#7A73FF] hover:text-[#7A73FF]'
            }`}
            onClick={toggleFollow}
            type="button"
          >
            {followed ? <BellRing size={15} /> : <Bell size={15} />}
            {followed ? 'Acompanhando' : 'Acompanhar partida'}
          </button>
          {followMsg && (
            <p className="mt-2.5 text-[12px] text-[#8A8F98]" role="status">
              {followMsg}
            </p>
          )}
        </div>
        {isFinished(match) && <p className="mt-3 text-[12px] text-[#8A8F98]">Partida encerrada.</p>}
        {lastUpdated && (
          <p className="mt-4 text-[11px] text-[#8A8F98]">
            Atualizado às {lastUpdated} · atualiza sozinho a cada 15 s
          </p>
        )}
      </section>

      {/* Grade de widgets com os dados da partida (Sentry) — só dados reais */}
      <section className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Informações da partida">
        {[
          { label: 'Competição', value: match.tournament?.name || 'Futebol', icon: <Trophy size={13} /> },
          { label: 'Rodada', value: match.round || '—', icon: <CalendarDays size={13} /> },
          { label: 'Data e hora', value: formatDateTime(match.startTimestamp), icon: <CalendarDays size={13} /> },
          { label: 'Local', value: match.venue || 'Não informado', icon: <MapPin size={13} /> },
        ].map((w) => (
          <div
            key={w.label}
            className="rounded-lg border border-white/10 bg-[#0C2E4E] p-4 transition-colors hover:border-[#7A73FF]/50"
          >
            <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#9ECBFF]">
              {w.icon} {w.label}
            </span>
            <p className="mt-2 text-[13px] font-bold leading-snug text-[#F7F8F8]">{w.value}</p>
          </div>
        ))}
      </section>

      <div className="mt-7 flex gap-6 overflow-x-auto border-b border-white/10" role="tablist" aria-label="Detalhes da partida">
        {(
          [
            { key: 'incidents', label: `Eventos (${incidents.length})`, icon: <Activity size={14} /> },
            { key: 'stats', label: 'Estatísticas', icon: <BarChart2 size={14} /> },
            { key: 'lineups', label: 'Escalações', icon: <Users size={14} /> },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 bg-transparent px-0.5 py-3 text-[13px] font-extrabold uppercase tracking-[0.05em] transition-colors ${
              tab === t.key
                ? 'border-[#635BFF] text-[#F7F8F8]'
                : 'border-transparent text-[#8A8F98] hover:text-[#D0D6E0]'
            }`}
            onClick={() => setTab(t.key)}
            role="tab"
            aria-selected={tab === t.key}
            type="button"
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <section className="pt-6">
        {tab === 'incidents' && (
          <div className="relative max-w-[760px]">
            {sortedIncidents.length === 0 ? (
              <EmptyState
                title="Nenhum lance registrado ainda"
                action={
                  <button
                    className="inline-flex items-center gap-2 border border-white/20 px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#F7F8F8] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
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
              </EmptyState>
            ) : (
              <>
                <span className="absolute bottom-2 left-[25px] top-2 w-px bg-white/10" aria-hidden="true" />
                {sortedIncidents.map((inc) => {
                  const localized = getLocalizedIncident(inc, match.homeTeam?.name ?? '', match.awayTeam?.name ?? '');
                  const isGoal = inc.type === 'goal';
                  return (
                    <article
                      key={String(inc.id)}
                      className={`relative grid grid-cols-[52px_30px_1fr_auto] items-start gap-2.5 border-b border-white/10 py-3.5 last:border-b-0 ${
                        isGoal ? 'rounded-lg border border-[#635BFF]/30 bg-[#635BFF]/10 px-3' : ''
                      }`}
                    >
                      <b className="font-mono text-[13px] font-extrabold text-[#9ECBFF]">
                        {inc.time}'
                        {inc.addedTime ? `+${inc.addedTime}` : ''}
                      </b>
                      <span className="relative z-10 rounded-full bg-[#0A1E33] py-0.5 text-center text-base leading-none" aria-hidden="true">
                        {incidentIcon(inc.type)}
                      </span>
                      <div>
                        <p className="m-0 text-[14px] text-[#F7F8F8]">
                          <strong>{localized.actionTitle}</strong>
                        </p>
                        {inc.assist1?.name && <small className="mt-0.5 block text-[11px] text-[#D0D6E0]">Assistência: {inc.assist1.name}</small>}
                        {inc.type === 'substitution' && inc.playerOut?.name && (
                          <small className="mt-0.5 block text-[11px] text-[#D0D6E0]">Sai: {inc.playerOut.name}</small>
                        )}
                        {localized.translatedText && <small className="mt-0.5 block text-[11px] text-[#D0D6E0]">{localized.translatedText}</small>}
                        <small className="mt-0.5 block text-[11px] text-[#8A8F98]">
                          {localized.teamName || (inc.isHome ? match.homeTeam?.name : match.awayTeam?.name)}
                        </small>
                      </div>
                      {isGoal && inc.homeScore !== undefined && (
                        <span className="border border-white/15 border-l-2 border-l-[#635BFF] bg-[#0C2E4E] px-2 py-1 font-mono text-[15px] font-extrabold text-[#F7F8F8]">
                          {inc.homeScore} x {inc.awayScore}
                        </span>
                      )}
                    </article>
                  );
                })}
              </>
            )}
          </div>
        )}

        {tab === 'stats' &&
          (stats ? (
            <div className="max-w-[720px]">
              <div className="mb-5 flex justify-between text-[12px] font-extrabold uppercase">
                <span>{match.homeTeam?.shortName || match.homeTeam?.name}</span>
                <span className="text-[#8A8F98]">Estatísticas</span>
                <span>{match.awayTeam?.shortName || match.awayTeam?.name}</span>
              </div>
              {STAT_ROWS.map((row) => {
                const [h, a] = row.get(stats);
                const total = h + a || 1;
                const fmt = row.format ?? ((v: number) => String(v));
                return (
                  <div className="mb-[18px]" key={row.label}>
                    <div className="mb-1.5 flex justify-between text-[12px] font-bold text-[#F7F8F8]">
                      <span className="font-mono">{fmt(h)}</span>
                      <span className="text-[#8A8F98]">{row.label}</span>
                      <span className="font-mono">{fmt(a)}</span>
                    </div>
                    <div className="flex h-2 overflow-hidden bg-white/10" role="img" aria-label={`${row.label}: ${fmt(h)} a ${fmt(a)}`}>
                      <div className="bg-[#7A73FF] transition-[width] duration-500" style={{ width: `${(h / total) * 100}%` }} />
                      <div className="bg-[#3D6EA5] transition-[width] duration-500" style={{ width: `${(a / total) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
              <p className="mt-2 text-[11px] text-[#8A8F98]">
                Números fornecidos pela fonte oficial da partida — nada aqui é estimado.
              </p>
            </div>
          ) : (
            <EmptyState
              title="Estatísticas indisponíveis"
              action={
                <button
                  className="inline-flex items-center gap-2 border border-white/20 px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#F7F8F8] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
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
            </EmptyState>
          ))}

        {tab === 'lineups' &&
          (lineups ? (
            <div className="grid gap-4 md:grid-cols-2">
              <LineupCard title={match.homeTeam?.name ?? 'Mandante'} side={lineups.home} />
              <LineupCard title={match.awayTeam?.name ?? 'Visitante'} side={lineups.away} />
            </div>
          ) : (
            <EmptyState
              title="Escalações indisponíveis"
              action={
                <button
                  className="inline-flex items-center gap-2 border border-white/20 px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#F7F8F8] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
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
            </EmptyState>
          ))}
      </section>
    </div>
  );
}
