// New Sports — Web Push (VAPID) + fanout de notificações.
// Chaves VAPID do .env. Subscriptions 410/404 são removidas.
import webpush from 'web-push';
import { getServiceClient } from './supabase.js';
import type { AppNotification, Match } from '../src/types.js';

export interface PushPrefs {
  goals?: boolean;
  cards?: boolean;
  matchStartEnd?: boolean;
  articles?: boolean;
  quickNotes?: boolean;
}

export interface PushSubscriptionRow {
  endpoint: string;
  p256dh: string;
  auth: string;
  prefs: PushPrefs;
  followed_matches: string[];
  followed_teams: string[];
}

let vapidConfigured = false;

export function vapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY || null;
}

export function configureVapid(): boolean {
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@newsports.local';
  if (!pub || !priv) return false;
  if (!vapidConfigured) {
    webpush.setVapidDetails(subject, pub, priv);
    vapidConfigured = true;
  }
  return true;
}

export async function getSubscriptions(): Promise<PushSubscriptionRow[]> {
  const db = getServiceClient();
  const { data, error } = await db.from('push_subscriptions').select('*');
  if (error) throw error;
  return (data ?? []).map((r) => {
    const row = r as Record<string, unknown>;
    return {
      endpoint: String(row.endpoint),
      p256dh: String(row.p256dh),
      auth: String(row.auth),
      prefs: (row.prefs as PushPrefs) ?? {},
      followed_matches: Array.isArray(row.followed_matches) ? (row.followed_matches as string[]) : [],
      followed_teams: Array.isArray(row.followed_teams) ? (row.followed_teams as string[]) : [],
    };
  });
}

export async function upsertSubscription(sub: {
  endpoint: string;
  p256dh: string;
  auth: string;
  prefs: PushPrefs;
}): Promise<PushSubscriptionRow> {
  const db = getServiceClient();
  const { data, error } = await db
    .from('push_subscriptions')
    .upsert(
      { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth, prefs: sub.prefs },
      { onConflict: 'endpoint' },
    )
    .select('*')
    .single();
  if (error) throw error;
  const row = data as Record<string, unknown>;
  return {
    endpoint: String(row.endpoint),
    p256dh: String(row.p256dh),
    auth: String(row.auth),
    prefs: (row.prefs as PushPrefs) ?? {},
    followed_matches: Array.isArray(row.followed_matches) ? (row.followed_matches as string[]) : [],
    followed_teams: Array.isArray(row.followed_teams) ? (row.followed_teams as string[]) : [],
  };
}

export async function removeSubscription(endpoint: string): Promise<void> {
  const db = getServiceClient();
  await db.from('push_subscriptions').delete().eq('endpoint', endpoint);
}

export async function toggleFollowMatch(endpoint: string, matchId: string): Promise<boolean> {
  const db = getServiceClient();
  const { data, error } = await db
    .from('push_subscriptions')
    .select('followed_matches')
    .eq('endpoint', endpoint)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Subscription não encontrada.');
  const list = new Set<string>(
    ((data as Record<string, unknown>).followed_matches as string[]) ?? [],
  );
  const followed = !list.has(matchId);
  if (followed) list.add(matchId);
  else list.delete(matchId);
  const { error: upErr } = await db
    .from('push_subscriptions')
    .update({ followed_matches: [...list] })
    .eq('endpoint', endpoint);
  if (upErr) throw upErr;
  return followed;
}

export async function toggleFollowTeam(endpoint: string, teamName: string): Promise<boolean> {
  const db = getServiceClient();
  const { data, error } = await db
    .from('push_subscriptions')
    .select('followed_teams')
    .eq('endpoint', endpoint)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Subscription não encontrada.');
  const list = new Set<string>(((data as Record<string, unknown>).followed_teams as string[]) ?? []);
  const followed = !list.has(teamName);
  if (followed) list.add(teamName);
  else list.delete(teamName);
  const { error: upErr } = await db
    .from('push_subscriptions')
    .update({ followed_teams: [...list] })
    .eq('endpoint', endpoint);
  if (upErr) throw upErr;
  return followed;
}

export async function sendPush(
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: unknown,
): Promise<void> {
  if (!configureVapid()) return;
  await webpush.sendNotification(sub, JSON.stringify(payload));
}

// Filtro de categoria por tipo de notificação.
export function prefsAllow(prefs: PushPrefs, type: AppNotification['type']): boolean {
  switch (type) {
    case 'GOAL':
      return prefs.goals !== false;
    case 'CARD':
      return prefs.cards !== false;
    case 'MATCH_START':
    case 'MATCH_END':
    case 'SYSTEM':
      return prefs.matchStartEnd !== false;
    case 'NEW_ARTICLE':
      return prefs.articles !== false;
    case 'QUICK_NOTE':
      return prefs.quickNotes !== false;
    default:
      return true;
  }
}

// Assinatura segue a partida/time? Quem não segue nada recebe tudo da
// categoria (opt-in por categoria); quem segue algo, só o que segue.
export function followsMatch(
  sub: PushSubscriptionRow,
  matchId: string | undefined,
  match?: Match,
): boolean {
  if (!matchId) return true;
  const followsAnything = sub.followed_matches.length > 0 || sub.followed_teams.length > 0;
  if (!followsAnything) return true;
  if (sub.followed_matches.includes(matchId)) return true;
  if (match) {
    if (sub.followed_teams.includes(match.homeTeam.name)) return true;
    if (sub.followed_teams.includes(match.awayTeam.name)) return true;
  }
  return false;
}

/** Envia a notificação via Web Push para as subscriptions elegíveis. */
export async function fanout(notification: AppNotification, match?: Match): Promise<number> {
  if (!configureVapid()) return 0;
  let subs: PushSubscriptionRow[];
  try {
    subs = await getSubscriptions();
  } catch (error) {
    console.warn('[push] não foi possível listar subscriptions:', (error as Error).message);
    return 0;
  }
  const payload = {
    title: notification.title,
    body: notification.message,
    type: notification.type,
    matchId: notification.matchId,
    articleSlug: notification.articleSlug,
    url: notification.articleSlug ? `/noticias/${notification.articleSlug}` : '/ao-vivo',
    timestamp: notification.timestamp,
  };
  let sent = 0;
  for (const sub of subs) {
    if (!prefsAllow(sub.prefs, notification.type)) continue;
    if (!followsMatch(sub, notification.matchId ? String(notification.matchId) : undefined, match)) {
      continue;
    }
    try {
      await sendPush(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        payload,
      );
      sent += 1;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 410 || status === 404) {
        await removeSubscription(sub.endpoint).catch(() => undefined);
      } else {
        console.warn('[push] falha ao enviar para', sub.endpoint.slice(0, 60), (error as Error).message);
      }
    }
  }
  return sent;
}
