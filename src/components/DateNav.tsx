import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { dateNavLabel } from '../lib/dateNav';
import { shiftDate } from '../lib/format';
import DayStrip, { type DayStripDay } from './DayStrip';
import MonthCalendarPopover from './MonthCalendarPopover';

/**
 * Navegação por data v2 (§2.4, Sofascore + Todoist): seta dia anterior ·
 * botão central "Hoje" (abre o calendário mensal) · seta próximo dia,
 * com a faixa de 7 dias abaixo (contagem de jogos + ponto de ao vivo).
 * As setas da faixa deslocam a janela de 7 dias. Usada na home e no
 * calendário — a data agora é navegada, não segmentada.
 */
export default function DateNav({
  selected,
  days,
  onSelect,
  onShiftWeek,
  dots = {},
}: {
  selected: string;
  days: DayStripDay[];
  onSelect: (date: string) => void;
  /** Desloca a janela de 7 dias (o pai move a âncora ±7 dias). */
  onShiftWeek: (dir: -1 | 1) => void;
  /** Pontos do calendário mensal (só para dias já carregados). */
  dots?: Record<string, { live?: boolean; followed?: boolean }>;
}) {
  const [calendarOpen, setCalendarOpen] = useState(false);

  return (
    <div className="date-nav">
      <div className="date-nav-row">
        <button
          type="button"
          className="icon-button"
          aria-label="Dia anterior"
          onClick={() => onSelect(shiftDate(selected, -1))}
        >
          <ChevronLeft size={17} />
        </button>
        <div className="month-calendar-wrap" style={{ flex: 1, minWidth: 0, display: 'flex' }}>
          <button
            type="button"
            className="date-nav-today"
            onClick={() => setCalendarOpen((v) => !v)}
            aria-expanded={calendarOpen}
            aria-label="Escolher data no calendário"
          >
            <CalendarDays size={15} aria-hidden="true" />
            {dateNavLabel(selected)}
          </button>
          {calendarOpen && (
            <MonthCalendarPopover
              selected={selected}
              dots={dots}
              onSelect={(date) => {
                setCalendarOpen(false);
                onSelect(date);
              }}
              onClose={() => setCalendarOpen(false)}
            />
          )}
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="Próximo dia"
          onClick={() => onSelect(shiftDate(selected, 1))}
        >
          <ChevronRight size={17} />
        </button>
      </div>
      <div className="date-nav-row">
        <button
          type="button"
          className="icon-button"
          style={{ width: 32, height: 32 }}
          aria-label="Semana anterior"
          onClick={() => onShiftWeek(-1)}
        >
          <ChevronLeft size={15} />
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <DayStrip days={days} selected={selected} onSelect={onSelect} />
        </div>
        <button
          type="button"
          className="icon-button"
          style={{ width: 32, height: 32 }}
          aria-label="Próxima semana"
          onClick={() => onShiftWeek(1)}
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
