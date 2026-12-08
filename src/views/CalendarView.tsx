import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Match } from '../types';
import { getCalendar } from '../lib/api';
import { buildCalendarMap, mergeCalendarMap } from '../lib/calendar';
import { dateLabel, isFinished, isLive, isScheduled, shiftDate, todayStr } from '../lib/format';
import { loadFollowedTeams } from '../lib/push';
import { Empty } from '../components/ui';
import DayStrip, { type DayStripDay } from '../components/DayStrip';
import DayListRow from '../components/DayListRow';
import WidgetHeading from '../components/WidgetHeading';

type StatusFilter = 'ALL' | 'LIVE' | 'FINISHED' | 'SCHEDULED';

function readDateParam(): string {
  const params = new URLSearchParams(window.location.search);
  const d = params.get('data');
  return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : todayStr();
}

/**
 * Calendário como lista vertical de dias (Craft): DayStrip sticky +
 * segmented de status + DayListRows (tile de data + linhas densas) +
 * "Mostrar dias anteriores" / "Carregar mais dias" + rail "Sua semana".
 */
export default function CalendarView() {
  const [anchor, setAnchor] = useState(readDateParam());
  const [days, setDays] = useState<Record<string, Match[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [failedDates, setFailedDates] = useState<string[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [followedCount, setFollowedCount] = useState(0);

  // Sincroniza com ?data= quando a navegação muda (home, DayStrip).
  useEffect(() => {
    const sync = () => setAnchor(readDateParam());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const windowDates = useMemo(() => Array.from({ length: 7 }, (_, i) => shiftDate(anchor, i)), [anchor]);

  useEffect(() => {
    setFollowedCount(loadFollowedTeams().length);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    // Falha de UM dia não apaga os outros nem vira "0 jogos": cada dia
    // marca ok/falha e o mapa é MESCLADO no anterior (mergeCalendarMap) —
    // dia que falhou mantém os jogos antigos; dia sem jogos na API é
    // dado real e substitui. Só quando TODOS os dias falham a página
    // mostra erro em vez do estado vazio.
    void Promise.all(
      windowDates.map((d) =>
        getCalendar(d)
          .then((list) => ({ date: d, matches: list, ok: true as const }))
          .catch(() => ({ date: d, matches: [] as Match[], ok: false as const })),
      ),
    )
      .then((results) => {
        if (!active) return;
        const failed = results.filter((r) => !r.ok).map((r) => r.date);
        setFailedDates(failed);
        setDays((prev) => (Object.keys(prev).length === 0 ? buildCalendarMap(results) : mergeCalendarMap(prev, results)));
        if (failed.length === windowDates.length) {
          setError('Não foi possível carregar o calendário. Verifique sua conexão e tente novamente.');
        }
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : 'Não foi possível carregar o calendário.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [windowDates, reloadKey]);

  const stripDays: DayStripDay[] = useMemo(
    () =>
      windowDates.map((date) => {
        const list = days[date] ?? [];
        // Dia que falhou e não tem dado antigo: contagem desconhecida
        // ("—"), não "0 jogos" — 0 é só para dia que a API confirmou vazio.
        const unknown = failedDates.includes(date) && list.length === 0;
        return { date, count: unknown ? undefined : list.length, hasLive: list.some(isLive) };
      }),
    [windowDates, days, failedDates],
  );

  const counts = useMemo(() => {
    const all = windowDates.flatMap((d) => days[d] ?? []);
    return {
      all: all.length,
      live: all.filter(isLive).length,
      finished: all.filter(isFinished).length,
      scheduled: all.filter(isScheduled).length,
    };
  }, [windowDates, days]);

  const filterMatch = (m: Match) => {
    if (statusFilter === 'LIVE') return isLive(m);
    if (statusFilter === 'FINISHED') return isFinished(m);
    if (statusFilter === 'SCHEDULED') return isScheduled(m);
    return true;
  };

  const selectDay = (date: string) => {
    setAnchor(date);
    window.history.replaceState({}, '', `/calendario?data=${date}`);
    document.getElementById('calendar-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const weekSummary = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const date = shiftDate(todayStr(), i);
        return { date, count: (days[date] ?? []).length, hasLive: (days[date] ?? []).some(isLive) };
      }),
    [days],
  );

  return (
    <div className="calendar-layout">
      <div className="calendar-main">
        {/* Faixa de dias sticky sob a top bar. */}
        <div className="calendar-strip-bar">
          <button
            type="button"
            className="icon-button calendar-strip-arrow"
            aria-label="Semana anterior"
            onClick={() => selectDay(shiftDate(anchor, -7))}
          >
            <ChevronLeft size={17} />
          </button>
          <div className="calendar-strip-middle">
            <span className="calendar-month">{dateLabel(anchor).replace(/^\w+,\s*/, '')}</span>
            <DayStrip days={stripDays} selected={anchor} onSelect={selectDay} />
          </div>
          <button
            type="button"
            className="icon-button calendar-strip-arrow"
            aria-label="Próxima semana"
            onClick={() => selectDay(shiftDate(anchor, 7))}
          >
            <ChevronRight size={17} />
          </button>
          <label className="calendar-date-picker">
            Escolher data
            <input
              aria-label="Escolher data"
              type="date"
              value={anchor}
              onChange={(e) => {
                if (e.target.value) selectDay(e.target.value);
              }}
            />
          </label>
        </div>

        {/* Segmented de status com contagens. */}
        <div className="segmented calendar-status" role="group" aria-label="Filtrar por status">
          <button type="button" className={`segmented-btn ${statusFilter === 'ALL' ? 'active' : ''}`} onClick={() => setStatusFilter('ALL')}>
            Todos ({counts.all})
          </button>
          <button type="button" className={`segmented-btn ${statusFilter === 'LIVE' ? 'active' : ''}`} onClick={() => setStatusFilter('LIVE')}>
            Ao vivo ({counts.live})
          </button>
          <button type="button" className={`segmented-btn ${statusFilter === 'FINISHED' ? 'active' : ''}`} onClick={() => setStatusFilter('FINISHED')}>
            Finalizados ({counts.finished})
          </button>
          <button type="button" className={`segmented-btn ${statusFilter === 'SCHEDULED' ? 'active' : ''}`} onClick={() => setStatusFilter('SCHEDULED')}>
            Agendados ({counts.scheduled})
          </button>
        </div>

        {error && (
          <p className="inline-alert" role="status">
            {error}
          </p>
        )}

        {failedDates.length > 0 && failedDates.length < windowDates.length && !loading && (
          <p className="inline-alert" role="status">
            Não foi possível carregar {failedDates.length} {failedDates.length === 1 ? 'dia' : 'dias'} desta semana — os
            jogos carregados estão abaixo.{' '}
            <button type="button" className="text-link" onClick={() => setReloadKey((k) => k + 1)}>
              Tentar novamente
            </button>
          </p>
        )}

        <button type="button" className="calendar-more-days" onClick={() => selectDay(shiftDate(anchor, -7))}>
          Mostrar dias anteriores ↑
        </button>

        {loading ? (
          <div style={{ display: 'grid', gap: 18 }}>
            <div className="skeleton" style={{ height: 180 }} />
            <div className="skeleton" style={{ height: 180 }} />
          </div>
        ) : counts.all === 0 && failedDates.length === windowDates.length ? (
          <Empty
            title="Não foi possível carregar o calendário"
            action={
              <button className="btn btn-primary" type="button" onClick={() => setReloadKey((k) => k + 1)}>
                Tentar novamente
              </button>
            }
          >
            O servidor de placares não respondeu para nenhum dia desta semana. Não é falta de jogos — tente novamente
            em alguns instantes.
          </Empty>
        ) : counts.all === 0 ? (
          <Empty
            title="Nenhuma partida nesta semana"
            action={
              <button className="btn btn-primary" type="button" onClick={() => selectDay(todayStr())}>
                Voltar para hoje
              </button>
            }
          >
            Não há jogos registrados para estes dias. Tente outra data no calendário.
          </Empty>
        ) : (
          <div className="calendar-list" id="calendar-list">
            {windowDates.map((date) => (
              <DayListRow key={date} date={date} matches={(days[date] ?? []).filter(filterMatch)} id={`day-${date}`} />
            ))}
          </div>
        )}

        <button type="button" className="calendar-more-days" onClick={() => selectDay(shiftDate(anchor, 7))}>
          Carregar mais dias ↓
        </button>
      </div>

      {/* Rail direito (desktop): "Sua semana". */}
      <aside className="calendar-rail" aria-label="Sua semana">
        <section className="widget">
          <WidgetHeading eyebrow="Próximos 7 dias" title="Sua semana" />
          <ul className="widget-list">
            {weekSummary.map((d) => (
              <li key={d.date}>
                <a href={`/calendario?data=${d.date}`}>
                  {dateLabel(d.date)}
                  <b>
                    {d.count} {d.count === 1 ? 'jogo' : 'jogos'}
                    {d.hasLive ? ' · ao vivo' : ''}
                  </b>
                </a>
              </li>
            ))}
          </ul>
          {followedCount > 0 && (
            <a className="text-link" href="/meus-times">
              Ver os jogos dos seus {followedCount} {followedCount === 1 ? 'time seguido' : 'times seguidos'} →
            </a>
          )}
        </section>
      </aside>
    </div>
  );
}
