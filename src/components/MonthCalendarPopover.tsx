import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { monthGrid } from '../lib/dateNav';
import { todayStr } from '../lib/format';

/**
 * Calendário mensal em popover (§2.4, Todoist): grade do mês
 * (domingo a sábado), dia atual circulado, botão HOJE, setas de mês,
 * ponto nos dias com jogos dos times favoritos e ponto de ao vivo
 * (vermelho) nos dias com jogo ao vivo. Tocar num dia seleciona;
 * fecha com Esc / clique fora / seleção. Os pontos só existem para
 * os dias que o pai já carregou — sem dado, sem ponto (nunca inventado).
 */
export default function MonthCalendarPopover({
  selected,
  onSelect,
  onClose,
  dots,
}: {
  selected: string;
  onSelect: (date: string) => void;
  onClose: () => void;
  dots: Record<string, { live?: boolean; followed?: boolean }>;
}) {
  const initial = new Date(`${selected}T12:00:00`);
  const [year, setYear] = useState(initial.getFullYear());
  const [month, setMonth] = useState(initial.getMonth());
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [onClose]);

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(year, month, 1));
  const today = todayStr();
  const dows = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

  return (
    <div className="month-calendar-popover" ref={ref} role="dialog" aria-label="Escolher data no calendário">
      <div className="month-calendar-head">
        <button
          type="button"
          className="icon-button"
          style={{ width: 32, height: 32 }}
          aria-label="Mês anterior"
          onClick={() => shiftMonth(-1)}
        >
          <ChevronLeft size={15} />
        </button>
        <b>{monthName}</b>
        <button
          type="button"
          className="icon-button"
          style={{ width: 32, height: 32 }}
          aria-label="Próximo mês"
          onClick={() => shiftMonth(1)}
        >
          <ChevronRight size={15} />
        </button>
        <button type="button" className="month-calendar-today-btn" onClick={() => onSelect(today)}>
          HOJE
        </button>
        <button type="button" className="icon-button" style={{ width: 32, height: 32 }} aria-label="Fechar calendário" onClick={onClose}>
          <X size={15} />
        </button>
      </div>
      <div className="month-calendar-grid" role="grid" aria-label={monthName}>
        {dows.map((d) => (
          <span key={d} className="month-calendar-dow">
            {d}
          </span>
        ))}
        {monthGrid(year, month)
          .flat()
          .map((cell) => {
            const dot = dots[cell.date];
            const day = Number(cell.date.slice(-2));
            return (
              <button
                key={cell.date}
                type="button"
                className={`month-calendar-day ${cell.date === today ? 'is-today' : ''} ${cell.date === selected ? 'is-selected' : ''} ${cell.inMonth ? '' : 'outside'}`}
                onClick={() => onSelect(cell.date)}
                aria-label={`${day} de ${monthName}${cell.date === today ? ' (hoje)' : ''}`}
              >
                {day}
                {dot?.live ? (
                  <span className="month-calendar-dot live" aria-label="Jogos ao vivo neste dia" />
                ) : dot?.followed ? (
                  <span className="month-calendar-dot" aria-label="Jogos dos seus times neste dia" />
                ) : null}
              </button>
            );
          })}
      </div>
    </div>
  );
}
