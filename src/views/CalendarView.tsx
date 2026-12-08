import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import type { Match } from '../types';
import { getCalendar } from '../lib/api';
import { dateLabel, isFinished, isLive, isScheduled, shiftDate, todayStr } from '../lib/format';
import { Empty, MatchCard, competitionColor } from '../components/ui';

type StatusFilter = 'ALL' | 'LIVE' | 'FINISHED' | 'SCHEDULED';

export default function CalendarView() {
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    (async () => {
      try {
        const data = await getCalendar(selectedDate);
        if (active) setMatches(data);
      } catch (e) {
        if (active) {
          setMatches([]);
          setError(e instanceof Error ? e.message : 'Não foi possível carregar o calendário.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedDate]);

  const filtered = useMemo(() => {
    if (statusFilter === 'LIVE') return matches.filter(isLive);
    if (statusFilter === 'FINISHED') return matches.filter(isFinished);
    if (statusFilter === 'SCHEDULED') return matches.filter(isScheduled);
    return matches;
  }, [matches, statusFilter]);

  const grouped = useMemo(() => {
    const groups = new Map<string, Match[]>();
    for (const m of filtered) {
      const name = m.tournament?.name || 'Outras competições';
      const list = groups.get(name) ?? [];
      list.push(m);
      groups.set(name, list);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  }, [filtered]);

  const today = todayStr();
  const yesterday = todayStr(-1);
  const tomorrow = todayStr(1);

  return (
    <>
      <div className="page-intro">
        <span className="eyebrow">Todas as competições disponíveis</span>
        <h1>Calendário</h1>
        <p>Consulte os jogos de futebol por data. Use as setas ou selecione um dia.</p>
      </div>

      <div className="calendar-toolbar">
        <button className="icon-button" aria-label="Dia anterior" onClick={() => setSelectedDate(shiftDate(selectedDate, -1))} type="button">
          <ChevronLeft size={17} />
        </button>
        <button onClick={() => setSelectedDate(today)} type="button" className={selectedDate === today ? 'active' : ''}>
          Hoje
        </button>
        <button onClick={() => setSelectedDate(yesterday)} type="button" className={selectedDate === yesterday ? 'active' : ''}>
          Ontem
        </button>
        <button onClick={() => setSelectedDate(tomorrow)} type="button" className={selectedDate === tomorrow ? 'active' : ''}>
          Amanhã
        </button>
        <button className="icon-button" aria-label="Próximo dia" onClick={() => setSelectedDate(shiftDate(selectedDate, 1))} type="button">
          <ChevronRight size={17} />
        </button>
        <label>
          Escolher data
          <input aria-label="Escolher data" type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
        </label>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 18 }}>
        {!loading && (
          <>
            <button className={`pill ${statusFilter === 'ALL' ? 'active' : ''}`} onClick={() => setStatusFilter('ALL')} type="button">
              Todos ({matches.length})
            </button>
            <button className={`pill ${statusFilter === 'LIVE' ? 'active-red' : ''}`} onClick={() => setStatusFilter('LIVE')} type="button">
              ● Ao vivo ({matches.filter(isLive).length})
            </button>
            <button className={`pill ${statusFilter === 'FINISHED' ? 'active' : ''}`} onClick={() => setStatusFilter('FINISHED')} type="button">
              Finalizados ({matches.filter(isFinished).length})
            </button>
            <button className={`pill ${statusFilter === 'SCHEDULED' ? 'active' : ''}`} onClick={() => setStatusFilter('SCHEDULED')} type="button">
              Agendados ({matches.filter(isScheduled).length})
            </button>
          </>
        )}
      </div>

      <div className="calendar-date">
        <CalendarDays size={20} />
        <h2 style={{ textTransform: 'capitalize' }}>{dateLabel(selectedDate)}</h2>
      </div>

      {error && (
        <p className="inline-alert" role="status">
          {error}
        </p>
      )}

      {loading ? (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="skeleton" style={{ height: 220 }} />
          <div className="skeleton" style={{ height: 220 }} />
        </div>
      ) : grouped.length === 0 ? (
        <Empty
          title="Nenhuma partida nesta data"
          action={
            <button className="btn btn-primary" type="button" onClick={() => setSelectedDate(todayStr())}>
              Voltar para hoje
            </button>
          }
        >
          Não há jogos registrados para este dia. Tente outra data no calendário.
        </Empty>
      ) : (
        grouped.map(([tournamentName, leagueMatches]) => (
          <section
            className="tournament-group"
            key={tournamentName}
            style={{ '--group-color': competitionColor(tournamentName) } as React.CSSProperties}
          >
            <h3>
              <Trophy size={15} /> {tournamentName}
            </h3>
            <div className="match-grid">
              {leagueMatches.map((m) => (
                <MatchCard key={String(m.id)} match={m} />
              ))}
            </div>
          </section>
        ))
      )}
      {!loading && grouped.length > 0 && (
        <p style={{ color: 'var(--color-secondary)', fontSize: 12 }}>{filtered.length} partidas nesta data.</p>
      )}
    </>
  );
}
