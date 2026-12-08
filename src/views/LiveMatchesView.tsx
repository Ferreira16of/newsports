import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, List, RefreshCw, Search, SlidersHorizontal } from 'lucide-react';
import type { Incident, Match } from '../types';
import { getCalendar, getMatchIncidents } from '../lib/api';
import { buildCalendarMap, mergeCalendarMap } from '../lib/calendar';
import { dayCounts, mergeMatches } from '../lib/counts';
import { isFinished, isLive, isScheduled, shiftDate, todayStr, updatedAgoLabel } from '../lib/format';
import { groupByTournament } from '../lib/match';
import { weekWindow } from '../lib/dateNav';
import { getLocalizedIncident } from '../utils/sportsTranslator';
import { Empty, SkeletonRow } from '../components/ui';
import DateNav from '../components/DateNav';
import FilterSheet, { type LiveStatusFilter } from '../components/FilterSheet';
import MatchGroup from '../components/MatchGroup';
import MatchSummaryPanel from '../components/MatchSummaryPanel';
import ScoreRow from '../components/ScoreRow';
import type { DayStripDay } from '../components/DayStrip';

type TimelineIncident = Incident & { match: Match };

/**
 * Console ao vivo v2 (§3): toolbar fixa, DateNav (setas + "Hoje" +
 * calendário mensal + faixa de 7 dias), pílulas de estado com contagem,
 * grupos v2 com "mostrados/total", FilterSheet no mobile, vista Linha
 * do tempo com trilho de 3px.
 *
 * A página mostra os jogos DO DIA com o ao vivo em primeiro — nunca
 * fica vazia só porque não há jogo ao vivo. A lista ao vivo continua
 * vindo do App (única fonte de verdade) via prop e é mesclada por id
 * nos jogos do dia; a view NÃO busca ao vivo por conta própria.
 */
export default function LiveMatchesView({
  live,
  loading,
  error,
  onRefresh,
}: {
  live: Match[];
  loading: boolean;
  error: string;
  onRefresh: () => void;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const [hubDate, setHubDate] = useState(todayStr());
  const [dayMatches, setDayMatches] = useState<Match[]>([]);
  const [weekMaps, setWeekMaps] = useState<Record<string, Match[]>>({});
  const [league, setLeague] = useState('TODAS');
  const [statusFilter, setStatusFilter] = useState<LiveStatusFilter | 'all'>('all');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [view, setView] = useState<'list' | 'timeline'>('list');
  const [timeline, setTimeline] = useState<TimelineIncident[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

  // Selo "atualizado há X s": marca a hora sempre que a lista do App muda.
  useEffect(() => {
    setLastUpdated(Date.now());
  }, [live]);

  // O refresh manual (botão) dispara o fetch do App; o spinner para
  // quando o carregamento dele termina.
  useEffect(() => {
    if (!loading) setRefreshing(false);
  }, [loading]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, []);

  // Jogos do dia selecionado, com refresh a cada 15s. O ao vivo do App
  // é mesclado por id quando o dia é hoje.
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const list = await getCalendar(hubDate);
        if (active) setDayMatches(list);
      } catch {
        /* mantém o último dado bom */
      }
    };
    void load();
    const timer = window.setInterval(load, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [hubDate]);

  // Calendários da janela de 7 dias (contagens da faixa + pontos).
  useEffect(() => {
    let active = true;
    const days = weekWindow(hubDate);
    void Promise.all(
      days.map((d) =>
        getCalendar(d)
          .then((list) => ({ date: d, matches: list, ok: true as const }))
          .catch(() => ({ date: d, matches: [] as Match[], ok: false as const })),
      ),
    ).then((results) => {
      if (!active) return;
      setWeekMaps((prev) => (Object.keys(prev).length === 0 ? buildCalendarMap(results) : mergeCalendarMap(prev, results)));
    });
    return () => {
      active = false;
    };
  }, [hubDate]);

  // Mesma mescla por IDENTIDADE do hub (lib/counts): o mesmo jogo
  // ESPN + Sofascore contava duas vezes no total. Sem dado nenhum
  // ainda, as pílulas mostram "—" (nunca 0 inventado no carregamento).
  const merged = useMemo(() => {
    if (hubDate !== todayStr()) return dayMatches;
    return mergeMatches(dayMatches, live);
  }, [dayMatches, live, hubDate]);

  const counts = useMemo(() => dayCounts(merged), [merged]);
  const countsUnknown = loading && dayMatches.length === 0 && merged.length === 0;
  const pillCount = (n: number) => (countsUnknown ? '—' : n);

  // Vista Linha do tempo: eventos de todos os jogos ao vivo num feed único.
  useEffect(() => {
    if (view !== 'timeline' || live.length === 0) return;
    let active = true;
    setTimelineLoading(true);
    void Promise.all(
      live.map((m) =>
        getMatchIncidents(m.id)
          .then((list) => list.map((inc) => ({ ...inc, match: m })))
          .catch(() => [] as TimelineIncident[]),
      ),
    ).then((lists) => {
      if (!active) return;
      const merged = lists
        .flat()
        .filter((i) => i.type !== 'period')
        .sort((a, b) => b.time - a.time || (b.addedTime ?? 0) - (a.addedTime ?? 0));
      setTimeline(merged);
      setTimelineLoading(false);
    });
    return () => {
      active = false;
    };
  }, [view, live]);

  const tournaments = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of merged) {
      const name = m.tournament?.name || 'Outras';
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));
  }, [merged]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return merged
      .filter((m) => {
        const okLeague = league === 'TODAS' || (m.tournament?.name || 'Outras') === league;
        const okStatus =
          statusFilter === 'all' ||
          (statusFilter === 'live' && isLive(m)) ||
          (statusFilter === 'finished' && isFinished(m)) ||
          (statusFilter === 'upcoming' && isScheduled(m));
        const okSearch =
          !q ||
          m.homeTeam?.name.toLowerCase().includes(q) ||
          m.awayTeam?.name.toLowerCase().includes(q) ||
          (m.tournament?.name ?? '').toLowerCase().includes(q);
        return okLeague && okStatus && okSearch;
      })
      .sort((a, b) => {
        // Ao vivo primeiro (por minuto), depois os demais por hora.
        const aLive = isLive(a) ? 1 : 0;
        const bLive = isLive(b) ? 1 : 0;
        if (aLive !== bLive) return bLive - aLive;
        return a.startTimestamp - b.startTimestamp;
      });
  }, [merged, league, statusFilter, query]);

  const grouped = useMemo(() => groupByTournament(filtered), [filtered]);

  const stripDays: DayStripDay[] = useMemo(
    () =>
      weekWindow(hubDate).map((date) => {
        const list = weekMaps[date];
        return { date, count: list ? list.length : undefined, hasLive: list ? list.some(isLive) : false };
      }),
    [hubDate, weekMaps],
  );

  const dots = useMemo(() => {
    const out: Record<string, { live?: boolean; followed?: boolean }> = {};
    for (const [date, list] of Object.entries(weekMaps)) {
      if (list.some(isLive)) out[date] = { live: true };
    }
    return out;
  }, [weekMaps]);

  const recentGoalByTournament = useMemo(() => {
    const set = new Set<string>();
    for (const m of live) {
      if (m.lastGoalTimestamp && Date.now() - m.lastGoalTimestamp * (m.lastGoalTimestamp < 1_000_000_000_000 ? 1000 : 1) < 5 * 60 * 1000) {
        set.add(m.tournament?.name || 'Outras');
      }
    }
    return set;
  }, [live]);

  return (
    <div className="live-layout">
      {/* Rail esquerdo de competições (desktop, sticky). */}
      <aside className="live-rail" aria-label="Competições do dia">
        <h2>Competições</h2>
        <button type="button" className={`live-rail-item ${league === 'TODAS' ? 'active' : ''}`} onClick={() => setLeague('TODAS')}>
          Todas as partidas <b>{merged.length}</b>
        </button>
        {tournaments.map(([name, count]) => (
          <button
            key={name}
            type="button"
            className={`live-rail-item ${league === name ? 'active' : ''}`}
            onClick={() => setLeague(name)}
          >
            <span>
              {recentGoalByTournament.has(name) && <i className="live-rail-dot" aria-label="Gol recente" />}
              {name}
            </span>
            <b>{count}</b>
          </button>
        ))}
      </aside>

      <div className="live-main">
        {/* Toolbar compacta fixa sob a top bar. */}
        <div className="live-toolbar">
          <span className="live-pill">
            <i /> {loading && live.length === 0 ? 'AO VIVO · Carregando…' : `AO VIVO · ${live.length} ${live.length === 1 ? 'jogo' : 'jogos'}`}
          </span>
          <span className="live-toolbar-updated">{updatedAgoLabel(lastUpdated, now)}</span>
          <button
            className="icon-button"
            aria-label="Atualizar placares"
            onClick={() => {
              setRefreshing(true);
              onRefresh();
            }}
            type="button"
          >
            <RefreshCw size={15} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
          </button>
          <span className="live-toolbar-spacer" />
          <button type="button" className="btn btn-ghost live-filter-btn" onClick={() => setFilterOpen(true)}>
            <SlidersHorizontal size={15} /> Filtros
          </button>
          <div className="segmented live-view-toggle" role="group" aria-label="Alternar vista">
            <button type="button" className={`segmented-btn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}>
              <List size={14} /> Lista
            </button>
            <button type="button" className={`segmented-btn ${view === 'timeline' ? 'active' : ''}`} onClick={() => setView('timeline')}>
              Linha do tempo
            </button>
          </div>
        </div>

        <DateNav
          selected={hubDate}
          days={stripDays}
          onSelect={setHubDate}
          onShiftWeek={(dir) => setHubDate(shiftDate(hubDate, dir * 7))}
          dots={dots}
        />

        {/* Pílulas de estado com contagem (Sofascore). */}
        <div className="status-pills" role="group" aria-label="Filtrar por estado" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`status-pill ${statusFilter === 'live' ? 'active' : ''}`}
            onClick={() => setStatusFilter(statusFilter === 'live' ? 'all' : 'live')}
            aria-pressed={statusFilter === 'live'}
          >
            <span className="status-dot" aria-hidden="true" />
            Ao vivo <span className="status-count">{pillCount(counts.live)}</span>
          </button>
          <button
            type="button"
            className={`status-pill ${statusFilter === 'finished' ? 'active' : ''}`}
            onClick={() => setStatusFilter(statusFilter === 'finished' ? 'all' : 'finished')}
            aria-pressed={statusFilter === 'finished'}
          >
            Encerrados <span className="status-count">{pillCount(counts.finished)}</span>
          </button>
          <button
            type="button"
            className={`status-pill ${statusFilter === 'upcoming' ? 'active' : ''}`}
            onClick={() => setStatusFilter(statusFilter === 'upcoming' ? 'all' : 'upcoming')}
            aria-pressed={statusFilter === 'upcoming'}
          >
            Próximos <span className="status-count">{pillCount(counts.scheduled)}</span>
          </button>
        </div>

        {/* Fileira de chips de competição rolável (mobile) + busca inline. */}
        <div className="live-chips-row">
          <div className="pill-row" role="group" aria-label="Filtrar por competição">
            <button className={`pill ${league === 'TODAS' ? 'active' : ''}`} onClick={() => setLeague('TODAS')}>
              Todas ({merged.length})
            </button>
            {tournaments.map(([t, count]) => (
              <button key={t} className={`pill ${league === t ? 'active' : ''}`} onClick={() => setLeague(t)}>
                {t} ({count})
              </button>
            ))}
          </div>
          <button
            type="button"
            className="icon-button live-search-toggle"
            aria-label="Buscar time ou liga"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((v) => !v)}
          >
            <Search size={15} />
          </button>
          {searchOpen && (
            <label className="search-field live-search-inline">
              <Search size={15} />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filtrar time ou liga..."
                aria-label="Filtrar time ou liga"
              />
            </label>
          )}
        </div>

        {error && (
          <p className="inline-alert" role="status">
            {error}
          </p>
        )}

        {loading && dayMatches.length === 0 ? (
          <div style={{ display: 'grid', gap: 8 }}>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </div>
        ) : view === 'timeline' ? (
          <div className="live-timeline">
            {timelineLoading ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
              </div>
            ) : timeline.length === 0 ? (
              <Empty title="Nenhum lance registrado ainda">
                Os eventos dos jogos ao vivo aparecem aqui quando estiverem disponíveis na fonte.
              </Empty>
            ) : (
              timeline.map((inc) => {
                const localized = getLocalizedIncident(inc, inc.match.homeTeam?.name ?? '', inc.match.awayTeam?.name ?? '');
                return (
                  <article key={`${inc.match.id}-${inc.id}`} className="live-timeline-item">
                    <b className="live-timeline-minute">
                      {inc.time}'{inc.addedTime ? `+${inc.addedTime}` : ''}
                    </b>
                    <span className="live-timeline-text">
                      <strong>{localized.actionTitle}</strong>
                      <small>
                        {inc.match.homeTeam?.name} x {inc.match.awayTeam?.name} · {inc.match.tournament?.name}
                      </small>
                      {localized.translatedText && <small>{localized.translatedText}</small>}
                    </span>
                    {inc.type === 'goal' && inc.homeScore !== undefined && (
                      <span className="live-timeline-score">
                        {inc.homeScore} x {inc.awayScore}
                      </span>
                    )}
                  </article>
                );
              })
            )}
          </div>
        ) : filtered.length === 0 ? (
          <Empty
            title={merged.length === 0 ? 'Nenhum jogo neste dia' : 'Nada por aqui com esses filtros'}
            action={
              merged.length === 0 ? (
                <a className="btn btn-primary" href="/calendario">
                  <CalendarDays size={15} /> Ver o calendário
                </a>
              ) : (
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={() => {
                    setLeague('TODAS');
                    setStatusFilter('all');
                    setQuery('');
                  }}
                >
                  Limpar filtros
                </button>
              )
            }
          >
            {merged.length === 0
              ? 'Não há jogos registrados para este dia. Tente outra data no calendário.'
              : 'Nenhum jogo corresponde à competição ou ao estado atual.'}
          </Empty>
        ) : (
          grouped.map((g) => (
            <MatchGroup
              key={g.name}
              name={g.name}
              country={g.country}
              matches={g.matches}
              total={merged.filter((m) => (m.tournament?.name || 'Outras') === g.name).length}
              pageSize={10}
              defaultOpen={g.matches.some(isLive)}
            >
              {(visible) => visible.map((m) => <ScoreRow key={String(m.id)} match={m} onOpen={setSelectedMatch} />)}
            </MatchGroup>
          ))
        )}

        <a className="btn btn-ghost" href="/calendario" style={{ marginTop: 22 }}>
          <CalendarDays size={15} /> Ver jogos de amanhã
        </a>
      </div>

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        status={statusFilter}
        onStatusChange={setStatusFilter}
        league={league}
        onLeagueChange={setLeague}
        tournaments={tournaments}
        matches={merged}
        onApply={() => {}}
      />

      <MatchSummaryPanel match={selectedMatch} onClose={() => setSelectedMatch(null)} />
    </div>
  );
}
