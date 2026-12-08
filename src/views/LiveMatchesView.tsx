import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, List, RefreshCw, Search, Trophy } from 'lucide-react';
import type { Incident, Match } from '../types';
import { getMatchIncidents } from '../lib/api';
import { updatedAgoLabel } from '../lib/format';
import { getLocalizedIncident } from '../utils/sportsTranslator';
import { Empty, SkeletonRow, competitionColor } from '../components/ui';
import ScoreRow from '../components/ScoreRow';

type TimelineIncident = Incident & { match: Match };

/**
 * Console ao vivo (Mixpanel + Monday + Flask): toolbar fixa, linhas
 * expansíveis com eventos inline, grupos colapsáveis com borda lateral,
 * rail de competições (desktop), vista Linha do tempo.
 *
 * NÃO busca ao vivo por conta própria: a lista vem do App (única fonte
 * de verdade, a mesma da sidebar/rail/tab bar). Antes a view tinha seu
 * próprio fetch com semântica de erro diferente do App — o App zerava a
 * lista no erro e a view mantinha a última boa, e a página mostrava
 * "Nenhum jogo ao vivo agora" na sidebar com 5 jogos no hub.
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
  const [league, setLeague] = useState('TODAS');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [view, setView] = useState<'list' | 'timeline'>('list');
  const [timeline, setTimeline] = useState<TimelineIncident[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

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
    for (const m of live) {
      const name = m.tournament?.name || 'Outras';
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));
  }, [live]);

  const filtered = live.filter((m) => {
    const okLeague = league === 'TODAS' || (m.tournament?.name || 'Outras') === league;
    const q = query.trim().toLowerCase();
    const okSearch =
      !q ||
      m.homeTeam?.name.toLowerCase().includes(q) ||
      m.awayTeam?.name.toLowerCase().includes(q) ||
      (m.tournament?.name ?? '').toLowerCase().includes(q);
    return okLeague && okSearch;
  });

  const grouped = useMemo(() => {
    const groups = new Map<string, Match[]>();
    for (const m of filtered) {
      const name = m.tournament?.name || 'Outras';
      const list = groups.get(name) ?? [];
      list.push(m);
      groups.set(name, list);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  }, [filtered]);

  const hasLive = live.length > 0;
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
      <aside className="live-rail" aria-label="Competições ao vivo">
        <h2>Competições</h2>
        <button type="button" className={`live-rail-item ${league === 'TODAS' ? 'active' : ''}`} onClick={() => setLeague('TODAS')}>
          Todas as partidas <b>{live.length}</b>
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
            <i /> AO VIVO · {live.length} {live.length === 1 ? 'jogo' : 'jogos'}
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
          <div className="segmented live-view-toggle" role="group" aria-label="Alternar vista">
            <button type="button" className={`segmented-btn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}>
              <List size={14} /> Lista
            </button>
            <button type="button" className={`segmented-btn ${view === 'timeline' ? 'active' : ''}`} onClick={() => setView('timeline')}>
              Linha do tempo
            </button>
          </div>
        </div>

        {/* Fileira de chips de competição rolável (mobile) + busca inline. */}
        <div className="live-chips-row">
          <div className="pill-row" role="group" aria-label="Filtrar por competição">
            <button className={`pill ${league === 'TODAS' ? 'active' : ''}`} onClick={() => setLeague('TODAS')}>
              Todas ({live.length})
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

        {loading ? (
          <div style={{ display: 'grid', gap: 8 }}>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </div>
        ) : !hasLive ? (
          <Empty
            title="Nenhuma partida ao vivo agora"
            action={
              <a className="btn btn-primary" href="/calendario">
                <CalendarDays size={15} /> Ver o calendário do dia
              </a>
            }
          >
            Não há jogos em andamento neste momento. O placar volta a se mexer assim que a próxima partida começar.
          </Empty>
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
            title="Nada por aqui com esses filtros"
            action={
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => {
                  setLeague('TODAS');
                  setQuery('');
                }}
              >
                Limpar filtros
              </button>
            }
          >
            Nenhum jogo ao vivo corresponde à competição ou à busca atual.
          </Empty>
        ) : (
          grouped.map(([name, matches]) => {
            const isCollapsed = Boolean(collapsed[name]);
            return (
              <section
                className="live-group"
                key={name}
                aria-label={name}
                style={{ '--group-color': competitionColor(name) } as React.CSSProperties}
              >
                <button
                  type="button"
                  className="live-group-head"
                  onClick={() => setCollapsed((c) => ({ ...c, [name]: !c[name] }))}
                  aria-expanded={!isCollapsed}
                >
                  <Trophy size={15} /> {name}
                  <small>
                    {matches.length} {matches.length === 1 ? 'jogo' : 'jogos'}
                  </small>
                  <span className={`live-group-chevron ${isCollapsed ? '' : 'open'}`} aria-hidden="true">
                    ‹
                  </span>
                </button>
                {!isCollapsed && matches.map((m) => <ScoreRow key={String(m.id)} match={m} />)}
              </section>
            );
          })
        )}

        <a className="btn btn-ghost" href="/calendario" style={{ marginTop: 22 }}>
          <CalendarDays size={15} /> Ver jogos de amanhã
        </a>
      </div>
    </div>
  );
}
