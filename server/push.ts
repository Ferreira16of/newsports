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
  /** Dono da inscrição (uuid do Supabase Auth) ou null (anônima, sem login). */
  user_id: string | null;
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

// ---------------------------------------------------------------------------
// Store de subscriptions + envio web-push (trocáveis em testes)
// ---------------------------------------------------------------------------

function rowFromDb(r: Record<string, unknown>): PushSubscriptionRow {
  return {
    endpoint: String(r.endpoint),
    p256dh: String(r.p256dh),
    auth: String(r.auth),
    prefs: (r.prefs as PushPrefs) ?? {},
    followed_matches: Array.isArray(r.followed_matches) ? (r.followed_matches as string[]) : [],
    followed_teams: Array.isArray(r.followed_teams) ? (r.followed_teams as string[]) : [],
    user_id: typeof r.user_id === 'string' ? r.user_id : null,
  };
}

/** Acesso às subscriptions. A implementação real usa o Supabase (service_role). */
export interface PushStore {
  /** Lista as inscrições; com userId, só as daquele usuário. Sem ele, todas. */
  list(userId?: string | null): Promise<PushSubscriptionRow[]>;
  upsert(sub: {
    endpoint: string;
    p256dh: string;
    auth: string;
    prefs: PushPrefs;
    userId?: string | null;
  }): Promise<PushSubscriptionRow>;
  remove(endpoint: string): Promise<void>;
}

const dbPushStore: PushStore = {
  async list(userId?: string | null): Promise<PushSubscriptionRow[]> {
    const db = getServiceClient();
    let query = db.from('push_subscriptions').select('*');
    if (typeof userId === 'string') query = query.eq('user_id', userId);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map((r) => rowFromDb(r as Record<string, unknown>));
  },

  async upsert(sub): Promise<PushSubscriptionRow> {
    const db = getServiceClient();
    const { data, error } = await db
      .from('push_subscriptions')
      .upsert(
        {
          endpoint: sub.endpoint,
          p256dh: sub.p256dh,
          auth: sub.auth,
          prefs: sub.prefs,
          user_id: sub.userId ?? null,
        },
        { onConflict: 'endpoint' },
      )
      .select('*')
      .single();
    if (error) throw error;
    return rowFromDb(data as Record<string, unknown>);
  },

  async remove(endpoint: string): Promise<void> {
    const db = getServiceClient();
    await db.from('push_subscriptions').delete().eq('endpoint', endpoint);
  },
};

let pushStore: PushStore = dbPushStore;

/** Testes apenas (server/push.test.ts): troca o store por uma fixture em memória. */
export function __setPushStore(store: PushStore | null): void {
  pushStore = store ?? dbPushStore;
}

export type PushSender = (
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: string,
) => Promise<unknown>;

let pushSender: PushSender = (sub, payload) => webpush.sendNotification(sub, payload);

/** Testes apenas (server/push.test.ts): troca o envio web-push por um mock. */
export function __setPushSender(sender: PushSender | null): void {
  pushSender = sender ?? ((sub, payload) => webpush.sendNotification(sub, payload));
}

export async function getSubscriptions(userId?: string | null): Promise<PushSubscriptionRow[]> {
  return pushStore.list(userId);
}

export async function upsertSubscription(
  sub: {
    endpoint: string;
    p256dh: string;
    auth: string;
    prefs: PushPrefs;
  },
  userId?: string | null,
): Promise<PushSubscriptionRow> {
  return pushStore.upsert({ ...sub, userId: userId ?? null });
}

export async function removeSubscription(endpoint: string): Promise<void> {
  await pushStore.remove(endpoint);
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
  await pushSender(sub, JSON.stringify(payload));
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

/**
 * Envia a notificação via Web Push para as subscriptions elegíveis.
 * @param opts.userId — com um id, só as inscrições daquele usuário; sem ele, todas.
 * @param opts.ignorePrefs — true ignora as preferências de categoria (teste de push).
 */
export async function fanout(
  notification: AppNotification,
  match?: Match,
  opts?: { userId?: string | null; ignorePrefs?: boolean },
): Promise<number> {
  if (!configureVapid()) return 0;
  let subs: PushSubscriptionRow[];
  try {
    subs = await getSubscriptions(opts?.userId ?? undefined);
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
    if (!opts?.ignorePrefs && !prefsAllow(sub.prefs, notification.type)) continue;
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

/**
 * Envia uma notificação de teste. userId null = admin: todas as inscrições.
 * Com userId, só as inscrições daquele usuário. Ignora as preferências de
 * categoria de propósito: o teste verifica a entrega, não o filtro.
 */
export async function sendTestPush(userId: string | null): Promise<number> {
  return fanout(
    {
      id: `test-${Date.now()}`,
      type: 'SYSTEM',
      title: '🔔 Notificação de teste',
      message: 'Se você recebeu esta notificação, o push do New Sports está funcionando.',
      timestamp: Date.now(),
    },
    undefined,
    { userId: userId ?? undefined, ignorePrefs: true },
  );
}
