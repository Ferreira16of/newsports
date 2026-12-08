import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart2,
  Bell,
  BellRing,
  Check,
  ChevronLeft,
  History,
  Info,
  ListOrdered,
  RefreshCw,
  Share2,
  Users,
} from 'lucide-react';
import type { Incident, Match, MatchLineups, MatchStats } from '../types';
import { followPushMatch, getCalendar, getMatch, getMatchIncidents, getMatchLineups, getMatchStatistics, errorMessage } from '../lib/api';
import { formatDateTime, isFinished, isLive, isScheduled } from '../lib/format';
import { countIncidentsByType, matchUpdatedLabel, selectRoundMatches, canShowPitch, type IncidentFilter } from '../lib/match';
import { enrichLineupsWithSofaPhotos, mergeIncidents, resolveMatchStats, useSofascoreEnrichment } from '../lib/sofascore';
import { getPushEndpoint, loadFollowedMatches, saveFollowedMatches } from '../lib/push';
import EmptyState from '../components/EmptyState';
import LineupComparison from '../components/LineupComparison';
import LineupPitch from '../components/LineupPitch';
import MatchEventFilter from '../components/MatchEventFilter';
import MatchH2H from '../components/MatchH2H';
import MatchStatsGroups from '../components/MatchStatsGroups';
import MatchTimeline from '../components/MatchTimeline';
import ScoreHeader from '../components/ScoreHeader';
import ScoreRow from '../components/ScoreRow';
import StickyActionBar from '../components/StickyActionBar';
import WidgetHeading from '../components/WidgetHeading';

type Segment = 'incidents' | 'stats' | 'lineups' | 'about' | 'round' | 'h2h';

/** Segmento ↔ ?tab= (deep-link da spec §5.2): lances/estatisticas/escalacoes/sobre/rodada/confrontos. */
const SEGMENT_TABS: Record<Segment, string> = {
  incidents: 'lances',
  stats: 'estatisticas',
  lineups: 'escalacoes',
  about: 'sobre',
  round: 'rodada',
  h2h: 'confrontos',
};

function readTabParam(): Segment | null {
  const tab = new URLSearchParams(window.location.search).get('tab');
  const entry = (Object.entries(SEGMENT_TABS) as Array<[Segment, string]>).find(([, t]) => t === tab);
  return entry ? entry[0] : null;
}

/** Campos de contexto (Sobre o jogo): mesmos 4 campos nas duas formas da faixa 3. */
function MatchContextFields({ match }: { match: Match }) {
  return (
    <>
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
    </>
  );
}

/**
 * Match center como grade de 4 faixas (sem rail): placar-herói em
 * largura total → Lances + Estatísticas lado a lado → Escalações em
 * largura total → Sobre o jogo + Outros jogos da rodada. Nada é
 * escondido em abas — as seções coexistem e os segmentos (mobile)
 * rolam até cada uma.
 */
export default function MatchDetailView({ id }: { id: string }) {
  const [match, setMatch] = useState<Match | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [stats, setStats] = useState<MatchStats | null>(null);
  const [lineups, setLineups] = useState<MatchLineups | null>(null);
  const [lineupSide, setLineupSide] = useState<'home' | 'away'>('home');
  const [lineupView, setLineupView] = useState<'pitch' | 'list'>('pitch');
  const [eventFilter, setEventFilter] = useState<IncidentFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [followed, setFollowed] = useState(() => loadFollowedMatches().includes(id));
  const [followMsg, setFollowMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('');
  const [roundMatches, setRoundMatches] = useState<Match[]>([]);

  // Enriquecimento Sofascore client-side (§11.6): resolve o event id
  // no navegador e busca statistics/lineups/incidents/h2h em paralelo,
  // cada um com fallback próprio. Nunca bloqueia a página: a base
  // ESPN já está na tela quando o Sofascore chega (ou falha).
  const sofa = useSofascoreEnrichment(match);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Polling só enquanto o jogo está ao vivo: encerrado e agendado não
  // mudam sozinhos — refetch a cada 15s neles seria tráfego à toa e o
  // texto "atualiza sozinho" seria mentira (item 7).
  useEffect(() => {
    if (match && !isLive(match)) return;
    const timer = window.setInterval(fetchData, 15000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, match?.status]);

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

  /** Compartilhar: copia o link da partida; o fallback é sempre copiar (desktop incluído). */
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard indisponível */
    }
  };

  const scrollTo = (sectionId: string, tab?: Segment) => {
    if (tab) {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', SEGMENT_TABS[tab]);
      window.history.replaceState({}, '', url.pathname + url.search);
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Deep-link ?tab= : rola até a seção na chegada (link compartilhado).
  useEffect(() => {
    const tab = readTabParam();
    if (!tab || loading) return;
    window.setTimeout(() => scrollTo(`match-${tab}`), 150);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[960px]">
        <div className="mb-4 h-[300px] animate-pulse rounded-lg bg-bg-deep" aria-hidden="true" />
        <div className="h-[220px] animate-pulse rounded-lg bg-bg-deep" aria-hidden="true" />
        <p className="mt-4 text-center text-[12px] text-text-muted">Carregando os dados da partida…</p>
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
              className="inline-flex items-center gap-2 bg-accent px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-white transition-colors hover:bg-accent-light"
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

  // Merge com o enriquecimento Sofascore (§11.6), por seção e com
  // fallback independente — a falha de um endpoint não derruba os outros.
  // Rodada 3, item 3: UMA fonte coerente por seção, nunca mistura sem
  // reconciliar. Stats (flat + grupos) vêm de resolveMatchStats: o
  // Sofascore só vence quando traz o par completo, senão a ESPN vale
  // por inteiro. Incidents vêm de mergeIncidents: a ESPN vence a
  // atribuição dos gols e o Sofascore só adiciona o que a ESPN não tem
  // (cartões, gols que a ESPN perdeu). A trava do placar final só vale
  // para jogo encerrado — ao vivo, o Sofascore pode ter um gol que a
  // ESPN ainda não polou, e o placar corrente não é final.
  const resolvedStats = resolveMatchStats({ stats: sofa.stats, groups: sofa.groups }, stats);
  const displayStats = resolvedStats.stats;
  // Cartões por grupo: da mesma fonte do flat — sem bigChances/xG
  // quando a fonte é a ESPN, sem inventar nada. O rótulo diz a fonte
  // real dos cartões.
  const displayGroups = resolvedStats.groups;
  const groupsSource = resolvedStats.source ?? 'ESPN';
  const displayLineups: MatchLineups | null =
    lineups && sofa.lineups
      ? enrichLineupsWithSofaPhotos(lineups, sofa.lineups)
      : (lineups ?? sofa.lineups);
  const finalScore =
    isFinished(match) && typeof match.homeScore?.current === 'number' && typeof match.awayScore?.current === 'number'
      ? { home: match.homeScore.current, away: match.awayScore.current }
      : undefined;
  const displayIncidents = sofa.incidents ? mergeIncidents(incidents, sofa.incidents, finalScore) : incidents;

  const sortedIncidents = [...displayIncidents].sort((a, b) => b.time - a.time || (b.addedTime ?? 0) - (a.addedTime ?? 0));
  const eventCounts = countIncidentsByType(sortedIncidents.filter((i) => i.type !== 'period'));
  const lineupCount = displayLineups ? displayLineups.home.starting.length + displayLineups.away.starting.length : 0;

  const segments: Array<{ key: Segment; label: string; icon: typeof Activity }> = [
    { key: 'incidents', label: `Lances (${displayIncidents.length})`, icon: Activity },
    { key: 'stats', label: 'Estatísticas', icon: BarChart2 },
    { key: 'lineups', label: 'Escalações', icon: Users },
    { key: 'about', label: 'Sobre', icon: Info },
    ...(roundMatches.length > 0
      ? [{ key: 'round' as Segment, label: 'Rodada', icon: ListOrdered }]
      : []),
    ...(sofa.h2h && sofa.h2h.length > 0
      ? [{ key: 'h2h' as Segment, label: 'Confrontos', icon: History }]
      : []),
  ];

  const followButton = (className: string) => (
    <button className={className} onClick={toggleFollow} type="button" aria-pressed={followed}>
      {followed ? <BellRing size={15} /> : <Bell size={15} />}
      <span className="match-top-btn-label">{followed ? 'Acompanhando ✓' : 'Acompanhar partida'}</span>
    </button>
  );

  return (
    <div className="match-layout">
      {/* Breadcrumb (Sofascore §5.2): Home › competição › jogo. */}
      <nav className="match-breadcrumb" aria-label="Navegação estrutural">
        <a href="/">Home</a>
        <span aria-hidden="true">›</span>
        <a href="/ao-vivo">{match.tournament?.name || 'Futebol'}</a>
        <span aria-hidden="true">›</span>
        <span aria-current="page">
          {match.homeTeam?.name} x {match.awayTeam?.name}
        </span>
      </nav>

      <div className="match-top-row">
        <a
          className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-accent-light transition-colors hover:text-accent-label"
          href="/ao-vivo"
        >
          <ChevronLeft size={15} /> Voltar para Ao vivo
        </a>
        <div className="match-top-actions">
          <button
            className="match-top-share"
            onClick={share}
            type="button"
            aria-label="Compartilhar partida"
          >
            {copied ? <Check size={14} /> : <Share2 size={14} />}
            <span className="match-top-btn-label">{copied ? 'Link copiado' : 'Compartilhar'}</span>
          </button>
          <button
            className="match-top-refresh"
            onClick={refresh}
            type="button"
            aria-label="Atualizar partida"
          >
            <RefreshCw size={14} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
            <span className="match-top-btn-label">Atualizar</span>
          </button>
          {followButton(`match-top-follow ${followed ? 'following' : ''}`)}
        </div>
      </div>

      <ScoreHeader match={match} incidents={displayIncidents} />

      {/* Barra de segmentos (mobile): rola até a seção — nada é escondido. */}
      <nav className="match-segments" aria-label="Seções da partida">
        {segments.map((s) => (
          <button key={s.key} type="button" onClick={() => scrollTo(`match-${s.key}`, s.key)}>
            <s.icon size={14} /> {s.label}
          </button>
        ))}
      </nav>

      <div className="match-grid">
        {/* Faixa 1 — Lances (7) + Estatísticas (5). */}
        <div className="match-band match-band-events-stats">
          <section id="match-incidents" className="match-section" aria-label="Lances">
            <WidgetHeading eyebrow="Minuto a minuto" title="Lances" />
            {sortedIncidents.length === 0 ? (
              <EmptyState
                title="Nenhum lance registrado ainda"
                action={
                  <button
                    className="inline-flex items-center gap-2 border border-border px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-text transition-colors hover:border-accent-light hover:text-accent-light"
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
              <>
                <MatchEventFilter filter={eventFilter} onChange={setEventFilter} counts={eventCounts} />
                <MatchTimeline
                  incidents={sortedIncidents}
                  homeName={match.homeTeam?.name ?? ''}
                  awayName={match.awayTeam?.name ?? ''}
                  homeScore={match.homeScore?.current}
                  awayScore={match.awayScore?.current}
                  filter={eventFilter}
                  live={isLive(match)}
                />
              </>
            )}
            {lastUpdated && (
              <p className="match-updated">{matchUpdatedLabel(match, lastUpdated)}</p>
            )}
          </section>

          <section id="match-stats" className="match-section" aria-label="Estatísticas">
            <WidgetHeading eyebrow="Números da partida" title="Estatísticas" />
            {/* Rodada 3: a rosca antiga duplicava os cartões por grupo
                (mesmo dado em duas apresentações) — os cartões são a
                apresentação única das estatísticas aqui. O StatsDonut
                continua existindo e sendo usado no MatchSummaryPanel. */}
            {displayStats && displayGroups.length > 0 ? (
              <>
                <MatchStatsGroups
                  groups={displayGroups}
                  homeLabel={match.homeTeam?.shortName || match.homeTeam?.name}
                  awayLabel={match.awayTeam?.shortName || match.awayTeam?.name}
                />
                <p className="stats-source">Estatísticas por grupo: {groupsSource}</p>
              </>
            ) : (
              <EmptyState
                title="Estatísticas indisponíveis"
                action={
                  <button
                    className="inline-flex items-center gap-2 border border-border px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-text transition-colors hover:border-accent-light hover:text-accent-light"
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
        </div>

        {/* Faixa 2 — Escalações em largura total (12 colunas): campo
            espelhado com fotos quando dá para posicionar (formationPlace
            da fonte), senão a lista por time. Nunca inventa formação. */}
        <section id="match-lineups" className="match-section match-lineups-band" aria-label="Escalações">
          <WidgetHeading
            eyebrow="Quem entra em campo"
            title={lineupCount > 0 ? <>Escalações · {lineupCount} titulares</> : 'Escalações'}
          />
          {displayLineups ? (
            <>
              {canShowPitch(displayLineups) && (
                <div className="segmented lineup-view-toggle" role="group" aria-label="Visualização das escalações">
                  <button
                    type="button"
                    className={`segmented-btn ${lineupView === 'pitch' ? 'active' : ''}`}
                    onClick={() => setLineupView('pitch')}
                    aria-pressed={lineupView === 'pitch'}
                  >
                    Campo
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${lineupView === 'list' ? 'active' : ''}`}
                    onClick={() => setLineupView('list')}
                    aria-pressed={lineupView === 'list'}
                  >
                    Lista
                  </button>
                </div>
              )}
              {lineupView === 'pitch' && canShowPitch(displayLineups) ? (
                <LineupPitch
                  lineups={displayLineups}
                  homeName={match.homeTeam?.name ?? 'Mandante'}
                  awayName={match.awayTeam?.name ?? 'Visitante'}
                  incidents={displayIncidents}
                />
              ) : (
                <LineupComparison
                  homeName={match.homeTeam?.name ?? 'Mandante'}
                  awayName={match.awayTeam?.name ?? 'Visitante'}
                  homeLogo={match.homeTeam?.logo}
                  awayLogo={match.awayTeam?.logo}
                  lineups={displayLineups}
                  side={lineupSide}
                  onSideChange={setLineupSide}
                  incidents={displayIncidents}
                />
              )}
            </>
          ) : (
            <EmptyState
              title="Escalações indisponíveis"
              action={
                <button
                  className="inline-flex items-center gap-2 border border-border px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-text transition-colors hover:border-accent-light hover:text-accent-light"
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

        {/* Faixa 3 — Sobre o jogo (4) + Outros jogos da rodada (8).
            Sem outros jogos, Sobre estica para 12 colunas. */}
        {roundMatches.length > 0 ? (
          <div className="match-band match-band-context-round">
            <section id="match-about" className="match-section match-context" aria-label="Contexto da partida">
              <WidgetHeading eyebrow="Contexto" title="Sobre o jogo" />
              <MatchContextFields match={match} />
            </section>

            <section id="match-round" className="match-section match-round" aria-label="Outros jogos da rodada">
              <WidgetHeading eyebrow={match.tournament?.name || 'Rodada'} title="Outros jogos da rodada" linkHref="/calendario" linkLabel="Ver calendário" />
              {roundMatches.map((m) => (
                <ScoreRow key={String(m.id)} match={m} />
              ))}
            </section>
          </div>
        ) : (
          <section id="match-about" className="match-section match-context match-context-wide" aria-label="Contexto da partida">
            <WidgetHeading eyebrow="Contexto" title="Sobre o jogo" />
            <MatchContextFields match={match} />
          </section>
        )}

        {/* Confrontos anteriores (§11.6): só existe com dado Sofascore real. */}
        {sofa.h2h && sofa.h2h.length > 0 && (
          <section id="match-h2h" className="match-section" aria-label="Confrontos anteriores">
            <WidgetHeading eyebrow="Histórico" title="Confrontos anteriores" />
            <MatchH2H
              events={sofa.h2h}
              homeName={match.homeTeam?.name ?? 'Mandante'}
              awayName={match.awayTeam?.name ?? 'Visitante'}
              homeShort={match.homeTeam?.shortName}
              awayShort={match.awayTeam?.shortName}
            />
          </section>
        )}
      </div>

      {/* Barra de ação fixa (mobile): Acompanhar + Compartilhar + Atualizar. */}
      <StickyActionBar>
        <button
          className={`sticky-action-primary ${followed ? 'following' : ''}`}
          onClick={toggleFollow}
          type="button"
          aria-pressed={followed}
        >
          {followed ? <BellRing size={15} /> : <Bell size={15} />}
          {followed ? 'Acompanhando' : 'Acompanhar partida'}
        </button>
        <button className="sticky-action-ghost" onClick={share} type="button" aria-label="Compartilhar partida">
          {copied ? <Check size={15} /> : <Share2 size={15} />}
          {copied ? 'Copiado' : 'Compartilhar'}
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
