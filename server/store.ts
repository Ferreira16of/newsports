// New Sports — persistência no Supabase (service_role).
// Substitui o db.ts em memória do backup. NENHUM conteúdo editorial é
// inventado aqui: matérias e notas só existem se o admin publicar.
// (O antigo syncRealSportsNews, que importava manchetes da ESPN e inventava
// corpo de matéria, foi descartado por completo.)
import { getServiceClient } from './supabase.js';
import type { AppNotification, Article, Incident, Match, QuickNote } from '../src/types.js';

export function slugify(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  return slug || 'materia';
}

// ---------------------------------------------------------------------------
// Mapeamento linha do banco -> tipos do frontend
// ---------------------------------------------------------------------------
function toArticle(row: Record<string, unknown>): Article {
  const content = String(row.content ?? '');
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    subtitle: String(row.subtitle ?? ''),
    content,
    coverImage: String(row.image_url ?? ''),
    author: {
      name: String(row.author_name ?? 'Redação New Sports'),
      role: String(row.author_role ?? 'Jornalista esportivo'),
      avatar: '',
    },
    category: (row.category as Article['category']) ?? 'Geral',
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    publishedAt: String(row.published_at ?? row.created_at ?? ''),
    featured: Boolean(row.featured),
    views: Number(row.views ?? 0),
    readingTime: Math.max(1, Math.ceil(content.split(/\s+/).length / 250)),
  };
}

function toNote(row: Record<string, unknown>): QuickNote {
  return {
    id: String(row.id),
    text: String(row.text),
    category: (row.category as QuickNote['category']) ?? 'URGENTE',
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    authorName: String(row.author_name ?? 'Redação New Sports'),
    publishedAt: String(row.published_at ?? row.created_at ?? ''),
  };
}

function toAppNotification(row: Record<string, unknown>): AppNotification {
  return {
    id: String(row.id),
    type: (row.type as AppNotification['type']) ?? 'SYSTEM',
    title: String(row.title),
    message: String(row.message),
    timestamp: new Date(String(row.created_at)).getTime(),
    matchId: row.match_id ? String(row.match_id) : undefined,
    read: false,
  };
}

export interface ArticleInput {
  title: string;
  subtitle: string;
  content: string;
  coverImage: string;
  authorName: string;
  authorRole: string;
  category: string;
  tags: string[];
  featured: boolean;
  status: 'draft' | 'published';
}

export interface NoteInput {
  text: string;
  category: string;
  imageUrl?: string;
  authorName: string;
}

export interface NotificationInput {
  type: AppNotification['type'];
  title: string;
  message: string;
  matchId?: string;
  articleId?: string;
  dedupeKey?: string;
}

// ---------------------------------------------------------------------------
// Artigos
// ---------------------------------------------------------------------------
export async function getArticles(filters?: {
  category?: string;
  tag?: string;
  search?: string;
}): Promise<Article[]> {
  const db = getServiceClient();
  let q = db
    .from('articles')
    .select('*')
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(100);
  if (filters?.category && filters.category !== 'Todos') q = q.ilike('category', filters.category);
  if (filters?.tag) q = q.contains('tags', [filters.tag]);
  if (filters?.search) {
    const s = filters.search.replace(/[%_,]/g, '');
    q = q.or(`title.ilike.%${s}%,subtitle.ilike.%${s}%`);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((r) => toArticle(r as Record<string, unknown>));
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  const db = getServiceClient();
  const { data, error } = await db
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  // views + 1 (best-effort; não falha a leitura se o update falhar)
  await db
    .from('articles')
    .update({ views: Number((data as Record<string, unknown>).views ?? 0) + 1 })
    .eq('id', (data as Record<string, unknown>).id as string);
  const updated = { ...(data as Record<string, unknown>), views: Number((data as Record<string, unknown>).views ?? 0) + 1 };
  return toArticle(updated);
}

async function uniqueSlug(base: string): Promise<string> {
  const db = getServiceClient();
  let slug = base;
  let n = 2;
  for (;;) {
    const { data } = await db.from('articles').select('id').eq('slug', slug).maybeSingle();
    if (!data) return slug;
    slug = `${base}-${n}`;
    n += 1;
  }
}

export async function addArticle(input: ArticleInput): Promise<Article> {
  const db = getServiceClient();
  const slug = await uniqueSlug(`${slugify(input.title)}-${Date.now().toString(36)}`);
  if (input.featured) {
    await db.from('articles').update({ featured: false }).eq('featured', true);
  }
  const { data, error } = await db
    .from('articles')
    .insert({
      slug,
      title: input.title,
      subtitle: input.subtitle,
      content: input.content,
      image_url: input.coverImage,
      author_name: input.authorName,
      author_role: input.authorRole,
      category: input.category,
      tags: input.tags,
      status: input.status,
      featured: input.featured,
    })
    .select('*')
    .single();
  if (error) throw error;
  const article = toArticle(data as Record<string, unknown>);
  if (input.status === 'published') {
    await addNotification({
      type: 'NEW_ARTICLE',
      title: '📰 Nova Matéria Publicada',
      message: article.title,
      articleId: article.id,
      dedupeKey: `article:${article.slug}`,
    });
  }
  return article;
}

export async function deleteArticle(id: string): Promise<boolean> {
  const db = getServiceClient();
  const { data, error } = await db.from('articles').delete().eq('id', id).select('id');
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

// ---------------------------------------------------------------------------
// Notas rápidas
// ---------------------------------------------------------------------------
export async function getNotes(category?: string): Promise<QuickNote[]> {
  const db = getServiceClient();
  let q = db.from('notes').select('*').order('published_at', { ascending: false }).limit(100);
  if (category && category !== 'TODOS') q = q.ilike('category', category);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((r) => toNote(r as Record<string, unknown>));
}

export async function addNote(input: NoteInput): Promise<QuickNote> {
  const db = getServiceClient();
  const { data, error } = await db
    .from('notes')
    .insert({
      text: input.text,
      category: input.category,
      image_url: input.imageUrl ?? null,
      author_name: input.authorName,
    })
    .select('*')
    .single();
  if (error) throw error;
  const note = toNote(data as Record<string, unknown>);
  await addNotification({
    type: 'QUICK_NOTE',
    title: `⚡ Nota Rápida: ${note.category}`,
    message: note.text.slice(0, 120),
  });
  return note;
}

export async function deleteNote(id: string): Promise<boolean> {
  const db = getServiceClient();
  const { data, error } = await db.from('notes').delete().eq('id', id).select('id');
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

// ---------------------------------------------------------------------------
// Notificações (registro; dedupe_key unique — insert ignora duplicata)
// ---------------------------------------------------------------------------
export async function getNotifications(): Promise<AppNotification[]> {
  const db = getServiceClient();
  const { data, error } = await db
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []).map((r) => toAppNotification(r as Record<string, unknown>));
}

/** Insere a notificação; retorna null se o dedupe_key já existia. */
export async function addNotification(input: NotificationInput): Promise<AppNotification | null> {
  const db = getServiceClient();
  const { data, error } = await db
    .from('notifications')
    .upsert(
      {
        type: input.type,
        title: input.title,
        message: input.message,
        match_id: input.matchId ?? null,
        article_id: input.articleId ?? null,
        dedupe_key: input.dedupeKey ?? null,
        sent: false,
      },
      { onConflict: 'dedupe_key', ignoreDuplicates: true },
    )
    .select('*')
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return toAppNotification(data as Record<string, unknown>);
}

export async function markNotificationSent(id: string): Promise<void> {
  const db = getServiceClient();
  await db.from('notifications').update({ sent: true }).eq('id', id);
}

// ---------------------------------------------------------------------------
// Partidas (upsert por external_id) e estado anterior (placar/status)
// ---------------------------------------------------------------------------
export interface StoredMatchRow {
  id: string;
  external_id: string;
  home_score: number | null;
  away_score: number | null;
  status: string;
  status_text: string;
  minute: string | null;
}

export async function upsertMatch(m: Match): Promise<{ row: StoredMatchRow; created: boolean }> {
  const db = getServiceClient();
  const existing = await getMatchByExternalId(String(m.externalId ?? m.id));
  const payload = {
    external_id: String(m.externalId ?? m.id),
    source: String(m.externalId ?? m.id).startsWith('espn-') ? 'espn' : 'sofascore',
    home_team: { id: m.homeTeam.id, name: m.homeTeam.name, shortName: m.homeTeam.shortName },
    away_team: { id: m.awayTeam.id, name: m.awayTeam.name, shortName: m.awayTeam.shortName },
    competition: { id: m.tournament.id, name: m.tournament.name },
    start_time:
      m.startTimestamp > 0 ? new Date(m.startTimestamp * 1000).toISOString() : null,
    status: m.status,
    status_text: m.statusText,
    minute: typeof m.minute === 'string' ? m.minute : m.minute != null ? String(m.minute) : null,
    home_score: m.homeScore?.current ?? null,
    away_score: m.awayScore?.current ?? null,
    venue: m.venue ?? null,
    last_checked: new Date().toISOString(),
    last_updated: new Date().toISOString(),
  };
  const { data, error } = await db
    .from('matches')
    .upsert(payload, { onConflict: 'external_id' })
    .select('id, external_id, home_score, away_score, status, status_text, minute')
    .single();
  if (error) throw error;
  return { row: data as StoredMatchRow, created: !existing };
}

export async function getMatchByExternalId(externalId: string): Promise<StoredMatchRow | null> {
  const db = getServiceClient();
  const { data, error } = await db
    .from('matches')
    .select('id, external_id, home_score, away_score, status, status_text, minute')
    .eq('external_id', externalId)
    .maybeSingle();
  if (error) throw error;
  return (data as StoredMatchRow | null) ?? null;
}

/** Partidas no banco com status ao vivo (para detectar fim de jogo quando somem do live). */
export async function getActiveStoredMatches(): Promise<Array<{ external_id: string; status: string }>> {
  const db = getServiceClient();
  const { data, error } = await db
    .from('matches')
    .select('external_id, status')
    .in('status', ['inprogress', '1st_half', 'halftime', '2nd_half', 'extratime', 'penalties'])
    .order('last_updated', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as Array<{ external_id: string; status: string }>;
}

export async function getLastScore(
  externalId: string,
): Promise<{ home: number; away: number; status: string } | null> {
  const row = await getMatchByExternalId(externalId);
  if (!row) return null;
  return { home: row.home_score ?? 0, away: row.away_score ?? 0, status: row.status };
}

export async function setLastScore(
  externalId: string,
  score: { home: number; away: number; status: string },
): Promise<void> {
  const db = getServiceClient();
  await db
    .from('matches')
    .update({
      home_score: score.home,
      away_score: score.away,
      status: score.status,
      last_checked: new Date().toISOString(),
      last_updated: new Date().toISOString(),
    })
    .eq('external_id', externalId);
}

// ---------------------------------------------------------------------------
// Incidentes (dedup por unique match_id + external_event_id)
// ---------------------------------------------------------------------------
export async function isIncidentKnown(externalMatchId: string, incidentId: string): Promise<boolean> {
  const match = await getMatchByExternalId(externalMatchId);
  if (!match) return false;
  const db = getServiceClient();
  const { data, error } = await db
    .from('match_events')
    .select('id')
    .eq('match_id', match.id)
    .eq('external_event_id', String(incidentId))
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function getKnownIncidentIds(externalMatchId: string): Promise<Set<string>> {
  const match = await getMatchByExternalId(externalMatchId);
  if (!match) return new Set();
  const db = getServiceClient();
  const { data, error } = await db
    .from('match_events')
    .select('external_event_id')
    .eq('match_id', match.id);
  if (error) throw error;
  return new Set((data ?? []).map((r) => String((r as Record<string, unknown>).external_event_id)));
}

const INCIDENT_TYPES = new Set([
  'goal',
  'yellowCard',
  'redCard',
  'yellowRedCard',
  'substitution',
  'var',
  'period',
  'penaltyMissed',
]);

/**
 * Incidentes persistidos em match_events para a partida (priming do
 * polling). `homeTeamName` resolve o lado, pois a linha guarda o nome do
 * time; sem ele, isHome fica false (o chamador normalmente tem o objeto
 * do jogo). Tipo desconhecido vira 'period' (a linha do tempo o filtra).
 */
export async function getStoredIncidents(
  externalMatchId: string,
  homeTeamName?: string,
): Promise<Incident[]> {
  const match = await getMatchByExternalId(externalMatchId);
  if (!match) return [];
  const db = getServiceClient();
  const { data, error } = await db
    .from('match_events')
    .select('external_event_id, type, minute, player, team, description')
    .eq('match_id', match.id)
    .order('minute', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((r) => {
    const row = r as Record<string, unknown>;
    const type = INCIDENT_TYPES.has(String(row.type)) ? (row.type as Incident['type']) : 'period';
    // O `registerIncident` grava na coluna `player` o nome de quem
    // ENTROU na substituição (playerIn) — na leitura, a substituição
    // volta como playerIn (não `player`), para o dedup por minuto +
    // quem-entrou casar com a linha fresca do summary e a lista de
    // substituições mostrar "Entra X · Sai Y" sem duplicar.
    const playerName = row.player ? String(row.player) : undefined;
    return {
      id: String(row.external_event_id),
      type,
      time: Number(row.minute ?? 0),
      isHome: homeTeamName ? String(row.team ?? '') === homeTeamName : false,
      ...(type === 'substitution' && playerName ? { playerIn: { name: playerName } } : {}),
      ...(type !== 'substitution' && playerName ? { player: { name: playerName } } : {}),
      text: row.description ? String(row.description) : undefined,
    };
  });
}

export async function registerIncident(
  externalMatchId: string,
  incident: Incident,
  match: Match,
): Promise<boolean> {
  const row = await getMatchByExternalId(externalMatchId);
  if (!row) return false;
  const db = getServiceClient();
  const { error } = await db.from('match_events').upsert(
    {
      external_event_id: String(incident.id),
      match_id: row.id,
      type: incident.type,
      minute: incident.time ?? 0,
      player:
        incident.player?.name ?? incident.playerIn?.name ?? incident.playerOut?.name ?? null,
      team: incident.isHome ? match.homeTeam.name : match.awayTeam.name,
      description: incident.text ?? incident.reason ?? '',
    },
    { onConflict: 'match_id,external_event_id', ignoreDuplicates: true },
  );
  if (error) throw error;
  return true;
}
