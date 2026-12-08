import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart2,
  Bell,
  BellRing,
  ChevronLeft,
  RefreshCw,
  Users,
} from 'lucide-react';
import type { Incident, Match, MatchLineups, MatchStats } from '../types';
import { followPushMatch, getCalendar, getMatch, getMatchIncidents, getMatchLineups, getMatchStatistics, errorMessage } from '../lib/api';
import { formatDateTime, isFinished, isScheduled } from '../lib/format';
import { selectRoundMatches } from '../lib/match';
import { getPushEndpoint, loadFollowedMatches, saveFollowedMatches } from '../lib/push';
import EmptyState from '../components/EmptyState';
import MatchTimeline from '../components/MatchTimeline';
import ScoreHeader from '../components/ScoreHeader';
import ScoreRow from '../components/ScoreRow';
import StatsDonut from '../components/StatsDonut';
import StickyActionBar from '../components/StickyActionBar';
import WidgetHeading from '../components/WidgetHeading';

function LineupCard({ title, side }: { title: string; side: MatchLineups['home'] }) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#0C2E4E] p-5 transition-colors hover:border-[#7A73FF]/50">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
        {/* min-w-0 + quebra de palavra no h3: o nome ("FEYENOORD ROTTERDAM")
            não pode empurrar a largura do card para além da fração do grid. */}
        <div className="min-w-0">
          <h3 className="font-sans text-base font-extrabold uppercase text-[#F7F8F8] [overflow-wrap:anywhere]">{title}</h3>
          {side.coach && <small className="text-[11px] text-[#8A8F98]">Técnico: {side.coach}</small>}
        </div>
        {side.formation && (
          <span className="inline-block shrink-0 bg-[#0A1E33] px-2 py-1 font-mono text-[11px] font-extrabold text-[#9ECBFF]">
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

type Segment = 'incidents' | 'stats' | 'lineups';

/**
 * Match center como dashboard de widgets: placar colapsável fixo,
 * barra de ação fixa (mobile), seções por âncora que coexistem
 * (Lances / Estatísticas / Escalações), widget Contexto e "Outros
 * jogos da rodada". Sem tabs que escondem conteúdo.
 */
export default function MatchDetailView({ id }: { id: string }) {
  const [match, setMatch] = useState<Match | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [stats, setStats] = useState<MatchStats | null>(null);
  const [lineups, setLineups] = useState<MatchLineups | null>(null);
  const [lineupSide, setLineupSide] = useState<'home' | 'away'>('home');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [followed, setFollowed] = useState(() => loadFollowedMatches().includes(id));
  const [followMsg, setFollowMsg] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [roundMatches, setRoundMatches] = useState<Match[]>([]);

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
      // Outros jogos da mesma competição e data (dado real de getCalendar).
      const date = new Date(m.startTimestamp < 1_000_000_000_000 ? m.startTimestamp * 1000 : m.startTimestamp);
      const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      getCalendar(dateStr)
        .then((list) => setRoundMatches(selectRoundMatches(list, id, m.tournament?.name ?? '')))
        .catch(() => setRoundMatches([]));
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

  const refresh = () => {
    setRefreshing(true);
    void fetchData();
  };

  const scrollTo = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  const sortedIncidents = [...incidents].sort((a, b) => b.time - a.time || (b.addedTime ?? 0) - (a.addedTime ?? 0));

  const segments: Array<{ key: Segment; label: string; icon: typeof Activity }> = [
    { key: 'incidents', label: `Lances (${incidents.length})`, icon: Activity },
    { key: 'stats', label: 'Estatísticas', icon: BarChart2 },
    { key: 'lineups', label: 'Escalações', icon: Users },
  ];

  return (
    <div className="match-layout">
      <div className="match-top-row">
        <a
          className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-[#7A73FF] transition-colors hover:text-[#9ECBFF]"
          href="/ao-vivo"
        >
          <ChevronLeft size={15} /> Voltar para Ao vivo
        </a>
        <button
          className="inline-flex items-center gap-2 border border-white/20 bg-transparent px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#F7F8F8] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
          onClick={refresh}
          type="button"
        >
          <RefreshCw size={14} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
          Atualizar
        </button>
      </div>

      <ScoreHeader match={match} onRefresh={refresh} refreshing={refreshing} />

      {/* Barra de segmentos (mobile): rola até a seção — nada é escondido. */}
      <nav className="match-segments" aria-label="Seções da partida">
        {segments.map((s) => (
          <button key={s.key} type="button" onClick={() => scrollTo(`match-${s.key}`)}>
            <s.icon size={14} /> {s.label}
          </button>
        ))}
      </nav>

      <div className="match-columns">
        <div className="match-main">
          {/* Lances */}
          <section id="match-incidents" className="match-section" aria-label="Lances">
            <WidgetHeading eyebrow="Minuto a minuto" title="Lances" />
            {sortedIncidents.length === 0 ? (
              <EmptyState
                title="Nenhum lance registrado ainda"
                action={
                  <button
                    className="inline-flex items-center gap-2 border border-white/20 px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#F7F8F8] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
                    type="button"
                    onClick={refresh}
                  >
                    <RefreshCw size={14} /> Atualizar
                  </button>
                }
              >
                Os eventos desta partida aparecerão aqui quando estiverem disponíveis na fonte.
              </EmptyState>
            ) : (
              <MatchTimeline
                incidents={sortedIncidents}
                homeName={match.homeTeam?.name ?? ''}
                awayName={match.awayTeam?.name ?? ''}
                homeScore={match.homeScore?.current}
                awayScore={match.awayScore?.current}
              />
            )}
            {lastUpdated && (
              <p className="match-updated">Atualizado às {lastUpdated} · atualiza sozinho a cada 15 s</p>
            )}
          </section>
        </div>

        {/* Rail direito (desktop): Estatísticas → Escalações → Contexto. */}
        <aside className="match-rail">
          <section id="match-stats" className="match-section" aria-label="Estatísticas">
            <WidgetHeading eyebrow="Números da partida" title="Estatísticas" />
            {stats ? (
              <StatsDonut
                stats={stats}
                homeLabel={match.homeTeam?.shortName || match.homeTeam?.name}
                awayLabel={match.awayTeam?.shortName || match.awayTeam?.name}
              />
            ) : (
              <EmptyState
                title="Estatísticas indisponíveis"
                action={
                  <button
                    className="inline-flex items-center gap-2 border border-white/20 px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#F7F8F8] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
                    type="button"
                    onClick={refresh}
                  >
                    <RefreshCw size={14} /> Tentar novamente
                  </button>
                }
              >
                A fonte não forneceu estatísticas para esta partida. Não exibimos números que não existem.
              </EmptyState>
            )}
          </section>

          <section id="match-lineups" className="match-section" aria-label="Escalações">
            <WidgetHeading eyebrow="Quem entra em campo" title="Escalações" />
            {lineups ? (
              <>
                <div className="segmented lineup-toggle" role="group" aria-label="Escolher time">
                  <button
                    type="button"
                    className={`segmented-btn ${lineupSide === 'home' ? 'active' : ''}`}
                    onClick={() => setLineupSide('home')}
                  >
                    Mandante
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${lineupSide === 'away' ? 'active' : ''}`}
                    onClick={() => setLineupSide('away')}
                  >
                    Visitante
                  </button>
                </div>
                <div className={`lineup-cards ${lineupSide === 'home' ? 'show-home' : 'show-away'}`}>
                  <div className="lineup-side home">
                    <LineupCard
                      title={match.homeTeam?.name ?? 'Mandante'}
                      side={lineups.home}
                    />
                  </div>
                  <div className="lineup-side away">
                    <LineupCard
                      title={match.awayTeam?.name ?? 'Visitante'}
                      side={lineups.away}
                    />
                  </div>
                </div>
              </>
            ) : (
              <EmptyState
                title="Escalações indisponíveis"
                action={
                  <button
                    className="inline-flex items-center gap-2 border border-white/20 px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#F7F8F8] transition-colors hover:border-[#7A73FF] hover:text-[#7A73FF]"
                    type="button"
                    onClick={refresh}
                  >
                    <RefreshCw size={14} /> Tentar novamente
                  </button>
                }
              >
                A fonte não forneceu as escalações desta partida. Elas aparecem aqui quando forem divulgadas.
              </EmptyState>
            )}
          </section>

          {/* Widget Contexto (substitui os 4 cartões de informação). */}
          <section className="match-section match-context" aria-label="Contexto da partida">
            <WidgetHeading eyebrow="Contexto" title="Sobre o jogo" />
            <dl>
              <div>
                <dt>Competição</dt>
                <dd>{match.tournament?.name || 'Futebol'}</dd>
              </div>
              <div>
                <dt>Rodada</dt>
                <dd>{match.round || '—'}</dd>
              </div>
              <div>
                <dt>Data e hora</dt>
                <dd>{formatDateTime(match.startTimestamp)}</dd>
              </div>
              <div>
                <dt>Local</dt>
                <dd>{match.venue || 'Não informado'}</dd>
              </div>
            </dl>
            {isFinished(match) && <p className="match-context-note">Partida encerrada.</p>}
            {isScheduled(match) && <p className="match-context-note">Partida agendada — o placar aparece aqui no apito inicial.</p>}
          </section>
        </aside>
      </div>

      {/* Outros jogos da rodada (só com dado real). */}
      {roundMatches.length > 0 && (
        <section className="match-round" aria-label="Outros jogos da rodada">
          <WidgetHeading eyebrow={match.tournament?.name || 'Rodada'} title="Outros jogos da rodada" linkHref="/calendario" linkLabel="Ver calendário" />
          {roundMatches.map((m) => (
            <ScoreRow key={String(m.id)} match={m} />
          ))}
        </section>
      )}

      {/* Barra de ação fixa (mobile): Acompanhar + Refresh. */}
      <StickyActionBar>
        <button
          className={`sticky-action-primary ${followed ? 'following' : ''}`}
          onClick={toggleFollow}
          type="button"
        >
          {followed ? <BellRing size={15} /> : <Bell size={15} />}
          {followed ? 'Acompanhando' : 'Acompanhar partida'}
        </button>
        <button className="sticky-action-ghost" onClick={refresh} type="button" aria-label="Atualizar">
          <RefreshCw size={15} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
          Atualizar
        </button>
      </StickyActionBar>
      {followMsg && (
        <p className="match-follow-msg" role="status">
          {followMsg}
        </p>
      )}
    </div>
  );
}
