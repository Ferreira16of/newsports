import { shiftDate, todayStr } from './format';

/**
 * Helpers da navegação por data (§2.4): grade do mês, rótulo do botão
 * central e janela de 7 dias. Tudo puro, para testes.
 */

export interface MonthCell {
  date: string;
  inMonth: boolean;
}

/** Grade do mês (domingo a sábado, 6 linhas × 7 colunas). */
export function monthGrid(year: number, month: number): MonthCell[][] {
  const first = new Date(year, month, 1);
  const startDow = first.getDay(); // 0 = domingo
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();
  const cells: MonthCell[] = [];
  for (let i = 0; i < 42; i++) {
    const dayNum = i - startDow + 1;
    if (dayNum < 1) {
      const d = daysInPrev + dayNum;
      const prev = month === 0 ? { y: year - 1, m: 11 } : { y: year, m: month - 1 };
      cells.push({ date: `${prev.y}-${String(prev.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, inMonth: false });
    } else if (dayNum > daysInMonth) {
      const d = dayNum - daysInMonth;
      const next = month === 11 ? { y: year + 1, m: 0 } : { y: year, m: month + 1 };
      cells.push({ date: `${next.y}-${String(next.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, inMonth: false });
    } else {
      cells.push({ date: `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`, inMonth: true });
    }
  }
  const rows: MonthCell[][] = [];
  for (let r = 0; r < 6; r++) rows.push(cells.slice(r * 7, r * 7 + 7));
  return rows;
}

/** Rótulo do botão central: "Hoje, 08 de dezembro" / "Amanhã, 09 de dezembro" / "08 de dezembro". */
export function dateNavLabel(dateStr: string, today = todayStr()): string {
  const d = new Date(`${dateStr}T12:00:00`);
  const label = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long' }).format(d);
  if (dateStr === today) return `Hoje, ${label}`;
  if (dateStr === shiftDate(today, 1)) return `Amanhã, ${label}`;
  const dow = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(d).replace('.', '');
  return `${dow}, ${label}`;
}

/** Janela de 7 dias centrada na data selecionada (selecionada − 3 … + 3). */
export function weekWindow(selected: string): string[] {
  return Array.from({ length: 7 }, (_, i) => shiftDate(selected, i - 3));
}

/** "08 dez · Hoje · segunda-feira" — rótulo de grupo de dia. */
export function dayGroupLabel(dateStr: string, today = todayStr()): string {
  const d = new Date(`${dateStr}T12:00:00`);
  const dayMonth = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(d).replace('.', '');
  const dow = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(d);
  if (dateStr === today) return `${dayMonth} · Hoje · ${dow}`;
  if (dateStr === shiftDate(today, 1)) return `${dayMonth} · Amanhã · ${dow}`;
  return `${dayMonth} · ${dow}`;
}
