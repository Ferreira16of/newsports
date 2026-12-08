import type { Article, QuickNote } from '../types';
import { dateGroupLabel } from './format';

/**
 * Feed único da home / notícias / notas (redesign total 2026-12-08):
 * matérias e notas viram linhas de uma timeline cronológica com
 * agrupadores de data — sem hero, sem lista numerada, sem grade.
 * Substitui `partitionHomeArticles` (removido).
 */

export interface FeedItem {
  id: string;
  kind: 'article' | 'note';
  publishedAt: string;
  article?: Article;
  note?: QuickNote;
}

export interface FeedGroup {
  label: string;
  items: FeedItem[];
}

function publishedMs(item: FeedItem): number {
  const ms = new Date(item.publishedAt).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

/** Mescla matérias e notas numa lista única, mais recente primeiro. */
export function toFeedItems(articles: Article[], notes: QuickNote[]): FeedItem[] {
  const items: FeedItem[] = [
    ...articles.map((article) => ({ id: `a-${article.id}`, kind: 'article' as const, publishedAt: article.publishedAt, article })),
    ...notes.map((note) => ({ id: `n-${note.id}`, kind: 'note' as const, publishedAt: note.publishedAt, note })),
  ];
  return items.sort((a, b) => publishedMs(b) - publishedMs(a));
}

/** Agrupa itens já ordenados por data, com rótulo ("Hoje", "Ontem", "12 de dezembro"). */
export function groupFeedItems(items: FeedItem[], limit = 12): FeedGroup[] {
  const groups: FeedGroup[] = [];
  let taken = 0;
  for (const item of items) {
    if (taken >= limit) break;
    const label = dateGroupLabel(item.publishedAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
    taken += 1;
  }
  return groups;
}

/** Home: feed único cronológico (matérias + notas), até `limit` itens. */
export function buildHomeFeed(articles: Article[], notes: QuickNote[], limit = 12): FeedGroup[] {
  return groupFeedItems(toFeedItems(articles, notes), limit);
}

function normalizeFeedText(text: string | undefined | null): string {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Plantão da home (item 7): o widget mostra SÓ o que o feed não mostra.
 * Com uma única matéria no ar ("O New Sports está no ar!"), a mesma
 * notícia aparecia no feed e no widget ao lado — o mesmo conteúdo duas
 * vezes na página. O feed é a fonte: uma nota sai do Plantão quando já
 * está no feed (mesmo id) ou quando seu texto casa com um item do feed
 * (mesmo título/texto, ex.: nota-espelho da matéria). Nota fora do
 * limite do feed (além dos 12 itens exibidos) continua no Plantão — ela
 * não duplica nada visível.
 */
export function selectPlantaoNotes(notes: QuickNote[], feedGroups: FeedGroup[]): QuickNote[] {
  const feedNoteIds = new Set<string>();
  const feedTexts = new Set<string>();
  for (const group of feedGroups) {
    for (const item of group.items) {
      if (item.kind === 'note' && item.note) feedNoteIds.add(String(item.note.id));
      const text = item.kind === 'article' ? item.article?.title : item.note?.text;
      const norm = normalizeFeedText(text);
      if (norm) feedTexts.add(norm);
    }
  }
  return notes.filter((n) => {
    if (feedNoteIds.has(String(n.id))) return false;
    const norm = normalizeFeedText(n.text);
    if (norm && feedTexts.has(norm)) return false;
    return true;
  });
}

/**
 * Matérias relacionadas da tira "Continue lendo" (ArticleDetailView):
 * as outras matérias da mesma categoria (a lista já vem filtrada por
 * categoria via `getArticles({ category })`), sem a matéria atual,
 * até `limit`. Com 1 única matéria no banco o resultado é `[]` — e
 * a tira some, por desenho (a view só renderiza com `length > 0`).
 */
export function selectRelated(articles: Article[], currentSlug: string, limit = 6): Article[] {
  return articles.filter((a) => a.slug !== currentSlug).slice(0, limit);
}

/** Rótulo de agrupador do live blog de notas: "Agora" / "Há 1 hora" / "Hoje mais cedo" / "Ontem" / data. */
export function noteRecencyLabel(publishedAt: string, nowMs = Date.now()): string {
  const ms = new Date(publishedAt).getTime();
  if (Number.isNaN(ms)) return 'Hoje mais cedo';
  const diffMin = Math.floor((nowMs - ms) / 60000);
  if (diffMin < 10) return 'Agora';
  if (diffMin < 120) return 'Há 1 hora';
  const now = new Date(nowMs);
  const d = new Date(ms);
  const sameDay = now.toDateString() === d.toDateString();
  if (sameDay) return 'Hoje mais cedo';
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (yesterday.toDateString() === d.toDateString()) return 'Ontem';
  return dateGroupLabel(publishedAt);
}

/** Agrupa notas para o live blog, na ordem de recência do rótulo. */
export function groupNotesByRecency(notes: QuickNote[]): FeedGroup[] {
  const order = ['Agora', 'Há 1 hora', 'Hoje mais cedo', 'Ontem'];
  const groups: FeedGroup[] = [];
  const sorted = [...notes].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
  for (const note of sorted) {
    const label = noteRecencyLabel(note.publishedAt);
    const existing = groups.find((g) => g.label === label);
    const item: FeedItem = { id: `n-${note.id}`, kind: 'note', publishedAt: note.publishedAt, note };
    if (existing) existing.items.push(item);
    else {
      // Grupos de recência primeiro; datas antigas vão para o fim.
      const idx = order.indexOf(label);
      const insertAt = idx === -1 ? groups.length : groups.findIndex((g) => order.indexOf(g.label) === -1 || order.indexOf(g.label) > idx);
      if (insertAt === -1) groups.push({ label, items: [item] });
      else groups.splice(insertAt, 0, { label, items: [item] });
    }
  }
  return groups;
}
