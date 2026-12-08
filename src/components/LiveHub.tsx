import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Match } from '../types';
import { getCalendar } from '../lib/api';
import { mergeCalendarMap } from '../lib/calendar';
import { dayCounts, mergeMatches } from '../lib/counts';
import { isLive, shiftDate, todayStr } from '../lib/format';
import { groupByTournament } from '../lib/match';
import { weekWindow } from '../lib/dateNav';
import { loadFollowedTeams } from '../lib/push';
import { Empty } from './ui';
import DateNav from './DateNav';
import MatchGroup from './MatchGroup';
import ScoreRow from './ScoreRow';
import type { DayStripDay } from './DayStrip';

type HubMode = 'all' | 'favorites' | 'competitions';
type StatusFilter = 'all' | 'live' | 'finished' | 'upcoming';

const MODES: Array<{ key: HubMode; label: string }> = [
  { key: 'all', label: 'Todos' },
  { key: 'favorites', label: 'Favoritos' },
  { key: 'competitions', label: 'Competições' },
];

/**
 * Hub de placares v2 (§2): abas de modo Todos/Favoritos/Competições,
 * DateNav (setas + "Hoje" + calendário mensal + faixa de 7 dias),
 * pílulas de estado com contagem, grupos por competição v2 com
 * "mostrados/total" e "Ver mais". O segmented Ao vivo/Hoje/Amanhã
 * morreu — a data agora é navegada. A linha abre o painel lateral.
 *
 * TODOS os modos agrupam por liga (item 2): o modo "Todos" era uma
 * lista plana sem cabeçalho de liga nem "mostrados/total" — agora
 * usa os mesmos grupos do modo "Competições". A diferença entre os
 * modos é só o RECORTE (todos os jogos / só os seguidos / todos
 * agrupados), não a forma de exibir.
 *
 * Contagens (item 4): o dia é a mescla do calendário com o ao vivo
 * do App por IDENTIDADE do jogo (lib/counts), não por id de fonte —
 * o mesmo jogo ESPN + Sofascore contava duas vezes no total e zero
 * no ao vivo de /meus-times. As pílulas mostram "—" enquanto não há
 * dado nenhum (nunca 0 inventado no carregamento).
 */
export default function LiveHub({
  live,
  hubDate,
  onHubDateChange,
  weekMaps,
  onOpenMatch,
}: {
  live: Match[];
  hubDate: string;
  onHubDateChange: (date: string) => void;
  /** Calendários já carregados da janela de 7 dias (contagens/pontos). */
  weekMaps: Record<string, Match[]>;
  onOpenMatch: (match: Match) => void;
}) {
  const [mode, setMode] = useState<HubMode>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [dayMatches, setDayMatches] = useState<Match[]>(() => weekMaps[hubDate] ?? []);
  const [loading, setLoading] = useState(false);
  const followedTeams = useMemo(() => loadFollowedTeams(), []);

  // Jogos do dia selecionado, com refresh a cada 15s. Falha NÃO zera:
  // mantém o último dado bom (mergeCalendarMap) em vez de virar "0 jogos".
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const list = await getCalendar(hubDate);
        if (!active) return;
        setDayMatches((prev) => mergeCalendarMap({ [hubDate]: prev }, [{ date: hubDate, matches: list, ok: true }])[hubDate]);
      } catch {
        /* mantém o último dado bom */
      } finally {
        if (active) setLoading(false);
      }
    };
    setLoading(true);
    void load();
    const timer = window.setInterval(load, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [hubDate]);

  // A janela de 7 dias da home pode trazer o dia antes do fetch próprio.
  useEffect(() => {
    const list = weekMaps[hubDate];
    if (list) setDayMatches((prev) => (prev.length === 0 ? list : prev));
  }, [hubDate, weekMaps]);

  const merged = useMemo(() => {
    if (hubDate !== todayStr()) return dayMatches;
    return mergeMatches(dayMatches, live);
  }, [dayMatches, live, hubDate]);

  const counts = useMemo(() => dayCounts(merged), [merged]);
  // Sem dado nenhum ainda (primeiro carregamento): pílulas e contador
  // mostram esqueleto/"—", nunca 0 — 0 é dado real, não estado inicial.
  const countsUnknown = loading && merged.length === 0;

  const filtered = useMemo(() => {
    let list = merged;
    if (mode === 'favorites') {
      list = list.filter((m) => followedTeams.includes(m.homeTeam?.name ?? '') || followedTeams.includes(m.awayTeam?.name ?? ''));
    }
    if (statusFilter === 'live') list = list.filter(isLive);
    else if (statusFilter === 'finished') list = list.filter((m) => m.status === 'finished');
    else if (statusFilter === 'upcoming') list = list.filter((m) => m.status === 'notstarted' || m.status === 'scheduled');
    return [...list].sort((a, b) => a.startTimestamp - b.startTimestamp);
  }, [merged, mode, statusFilter, followedTeams]);

  const groups = useMemo(() => groupByTournament(filtered), [filtered]);
  const totalsByTournament = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of merged) {
      const name = m.tournament?.name || 'Outras';
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return map;
  }, [merged]);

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
      const hasLive = list.some(isLive);
      const hasFollowed = list.some(
        (m) => followedTeams.includes(m.homeTeam?.name ?? '') || followedTeams.includes(m.awayTeam?.name ?? ''),
      );
      if (hasLive || hasFollowed) out[date] = { live: hasLive, followed: hasFollowed };
    }
    return out;
  }, [weekMaps, followedTeams]);

  const pillCount = (n: number) => (countsUnknown ? '—' : n);

  return (
    <section className="live-hub" aria-label="Placares">
      {/* Abas de modo (Sofascore): Todos / Favoritos / Competições. */}
      <div className="live-hub-head">
        <div className="segmented hub-modes" role="group" aria-label="Modo dos placares">
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              className={`segmented-btn ${mode === m.key ? 'active' : ''}`}
              onClick={() => setMode(m.key)}
              aria-pressed={mode === m.key}
            >
              {m.label}
            </button>
          ))}
        </div>
        <span className="live-hub-count">
          {countsUnknown ? 'Carregando…' : `${merged.length} ${merged.length === 1 ? 'jogo' : 'jogos'}`}
        </span>
      </div>

      <DateNav
        selected={hubDate}
        days={stripDays}
        onSelect={onHubDateChange}
        onShiftWeek={(dir) => onHubDateChange(shiftDate(hubDate, dir * 7))}
        dots={dots}
      />

      {/* Filtros de estado em pílulas, com contagem real. */}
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

      {countsUnknown ? (
        <div className="live-hub-loading">
          <div className="skeleton" style={{ height: 62 }} />
          <div className="skeleton" style={{ height: 62 }} />
          <div className="skeleton" style={{ height: 62 }} />
        </div>
      ) : mode === 'favorites' && followedTeams.length === 0 ? (
        <Empty
          title="Você ainda não segue nenhum time"
          action={
            <a className="btn btn-primary" href="/meus-times">
              Seguir um time
            </a>
          }
        >
          Siga seus times em Meus times para ver só os jogos deles aqui.
        </Empty>
      ) : filtered.length === 0 ? (
        <Empty
          title={mode === 'favorites' ? 'Nenhum jogo dos seus times neste dia' : 'Nenhum jogo neste dia'}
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
          {groups.map((g) => (
            <MatchGroup
              key={g.name}
              name={g.name}
              country={g.country}
              matches={g.matches}
              total={totalsByTournament.get(g.name)}
              pageSize={10}
              defaultOpen={g.matches.some(isLive)}
            >
              {(visible) => visible.map((m) => <ScoreRow key={String(m.id)} match={m} onOpen={onOpenMatch} />)}
            </MatchGroup>
          ))}
        </div>
      )}

      <a className="text-link live-hub-more" href="/ao-vivo">
        Todos os placares <ArrowRight size={13} />
      </a>
    </section>
  );
}
