import type { Match } from '../types';

/** Normaliza timestamp: a API pode devolver segundos ou milissegundos. */
export function toMs(value: number | string | undefined | null): number {
  if (value === undefined || value === null) return 0;
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n) || n <= 0) return 0;
  return n < 1_000_000_000_000 ? n * 1000 : n;
}

export function formatDateTime(value?: string | number): string {
  if (value === undefined || value === null || value === '') return 'Agora';
  const date = typeof value === 'number' ? new Date(toMs(value)) : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Agora';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "8 dez, 11:00" — formato curto para colunas estreitas (feed ao vivo). */
export function formatDateShort(value?: string | number): string {
  if (value === undefined || value === null || value === '') return 'Agora';
  const date = typeof value === 'number' ? new Date(toMs(value)) : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Agora';
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}, ${formatTime(value)}`;
}

export function formatDateLong(value?: string | number): string {
  if (value === undefined || value === null || value === '') return '';
  // Data "AAAA-MM-DD" pura é meia-noite UTC no JS; no Brasil (-03) viraria o dia anterior.
  // Por isso, trata como meio-dia local, igual ao dateLabel.
  const date =
    typeof value === 'number'
      ? new Date(toMs(value))
      : /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T12:00:00`)
        : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(date);
}

export function formatTime(value?: string | number): string {
  if (value === undefined || value === null || value === '') return '';
  const date = typeof value === 'number' ? new Date(toMs(value)) : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(date);
}

/** "há 5 min", "há 2 h", "ontem", ou data curta. */
export function timeAgo(value?: string | number): string {
  if (value === undefined || value === null || value === '') return 'Agora';
  const ms = typeof value === 'number' ? toMs(value) : new Date(value).getTime();
  if (!ms || Number.isNaN(ms)) return 'Agora';
  const diffMin = Math.floor((Date.now() - ms) / 60000);
  if (diffMin < 1) return 'Agora mesmo';
  if (diffMin < 60) return `Há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Há ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Ontem';
  if (diffDays < 7) return `Há ${diffDays} dias`;
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(ms));
}

export function score(m: Match): string {
  const home = m.homeScore?.current;
  const away = m.awayScore?.current;
  const started = m.status !== 'notstarted' && m.status !== 'scheduled';
  if (!started) return formatTime(m.startTimestamp);
  return `${home ?? '–'} x ${away ?? '–'}`;
}

const LIVE_STATUSES = ['inprogress', '1st_half', 'halftime', '2nd_half', 'extratime', 'penalties'];

export function isLive(m: Match): boolean {
  return LIVE_STATUSES.includes(m.status);
}

export function isFinished(m: Match): boolean {
  return m.status === 'finished';
}

export function isScheduled(m: Match): boolean {
  return m.status === 'notstarted' || m.status === 'scheduled';
}

export function statusLabel(m: Match): string {
  if (isLive(m)) return typeof m.minute === 'string' && m.minute ? m.minute : m.minute ? `${m.minute}'` : 'AO VIVO';
  if (isFinished(m)) return 'Fim de jogo';
  if (isScheduled(m)) return formatTime(m.startTimestamp);
  return m.statusText || '—';
}

/** "Atualizado agora" / "Atualizado há 12 s" / "Atualizado há 2 min" — selo do feed ao vivo. */
export function updatedAgoLabel(updatedAtMs: number | null, nowMs = Date.now()): string {
  if (!updatedAtMs) return 'Atualizando…';
  const diffSec = Math.max(0, Math.floor((nowMs - updatedAtMs) / 1000));
  if (diffSec < 5) return 'Atualizado agora mesmo';
  if (diffSec < 60) return `Atualizado há ${diffSec} s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Atualizado há ${diffMin} min`;
  return `Atualizado há ${Math.floor(diffMin / 60)} h`;
}

export function todayStr(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function shiftDate(dateStr: string, offsetDays: number): string {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dateLabel(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(d);
}

/** Rótulo de agrupador de data do feed: "Hoje" / "Ontem" / "12 de dezembro" (com ano quando não é o ano atual). */
export function dateGroupLabel(value?: string | number, now = new Date()): string {
  if (value === undefined || value === null || value === '') return 'Hoje';
  const ms = typeof value === 'number' ? toMs(value) : new Date(value).getTime();
  if (!ms || Number.isNaN(ms)) return 'Hoje';
  const d = new Date(ms);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (sameDay(d, now)) return 'Hoje';
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (sameDay(d, yesterday)) return 'Ontem';
  const withYear = d.getFullYear() !== now.getFullYear();
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    ...(withYear ? { year: 'numeric' } : {}),
  }).format(d);
}

/** Saudação da home ("Bom dia" / "Boa tarde" / "Boa noite") pela hora local. */
export function greeting(now = new Date()): string {
  const h = now.getHours();
  if (h < 6) return 'Boa noite';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Rótulo curto de dia ("sex", 5) para os chips do DayStrip. */
export function dayChipLabel(dateStr: string): { dow: string; day: number; monthYear: string } {
  const d = new Date(`${dateStr}T12:00:00`);
  return {
    dow: new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(d).replace('.', ''),
    day: d.getDate(),
    monthYear: new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(d),
  };
}

/** "Dezembro de 2026" — só o mês com inicial maiúscula (o `pt-BR`
 * do Intl devolve "dezembro de 2026" todo minúsculo; `text-transform:
 * capitalize` no CSS capitalizava também o "de" → "Dezembro De 2026"). */
export function formatMonthYear(year: number, month: number): string {
  const raw = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(year, month, 1));
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/** Slug de URL a partir de um texto (título de matéria ou h2 do corpo). */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
