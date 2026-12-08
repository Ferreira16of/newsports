import type { UserNotificationPreferences } from '../types';
import { getVapidPublicKey, subscribePush, unsubscribePush } from './api';

export const PUSH_PREFS_KEY = 'ns-push-prefs';
export const PUSH_ENDPOINT_KEY = 'ns-push-endpoint';

export const DEFAULT_PREFS: UserNotificationPreferences = {
  enabled: true,
  goals: true,
  cards: true,
  matchStartEnd: true,
  articles: true,
  quickNotes: true,
  sound: false,
};

export function loadPrefs(): UserNotificationPreferences {
  try {
    const raw = localStorage.getItem(PUSH_PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<UserNotificationPreferences>) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs: UserNotificationPreferences): void {
  try {
    localStorage.setItem(PUSH_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* armazenamento indisponível */
  }
}

export function isPushSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window;
}

export function getPushPermission(): NotificationPermission {
  if (!('Notification' in window)) return 'denied';
  return Notification.permission;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isPushSupported()) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch (err) {
    console.warn('Não foi possível registrar o service worker:', err);
    return null;
  }
}

/**
 * Access token da sessão (null sem login ou sem Auth configurado).
 * Import dinâmico de propósito: ./supabase lê import.meta.env (só
 * existe no bundle Vite) — o import estático quebraria quem importa
 * push.ts fora do navegador (ex.: src/lib/account.test.ts no node).
 */
async function currentAccessToken(): Promise<string | null> {
  try {
    const { getAccessToken } = await import('./auth-utils');
    const { supabase } = await import('./supabase');
    return await getAccessToken(supabase);
  } catch {
    return null;
  }
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const base64Safe = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64Safe);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

export async function getSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

/**
 * Ativa as notificações push: registra o SW, explica o benefício ao pedir
 * permissão e cria a subscription no backend com as preferências do usuário.
 * Retorna a subscription criada, ou null se o usuário recusar / não suportar.
 */
export async function enablePush(prefs: UserNotificationPreferences): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  const registration = await registerServiceWorker();
  if (!registration) return null;

  const existing = await registration.pushManager.getSubscription();
  if (existing) {
    try {
      localStorage.setItem(PUSH_ENDPOINT_KEY, existing.endpoint);
    } catch {
      /* ignora */
    }
    // Reenvia com o token atual: vincula ao user_id uma inscrição criada
    // antes do login (upsert por endpoint, sem duplicar).
    try {
      await subscribePush(
        existing,
        {
          goals: prefs.goals,
          cards: prefs.cards,
          matchStartEnd: prefs.matchStartEnd,
          articles: prefs.articles,
          quickNotes: prefs.quickNotes,
        },
        await currentAccessToken(),
      );
    } catch {
      /* a subscription local continua válida; o vínculo tenta de novo depois */
    }
    return existing;
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return null;

  const vapidKey = await getVapidPublicKey();
  if (!vapidKey) {
    console.warn('Chave VAPID indisponível — push não configurado no servidor.');
    return null;
  }

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidKey),
  });

  // Com login, o token vincula a inscrição ao user_id no servidor.
  await subscribePush(
    subscription,
    {
      goals: prefs.goals,
      cards: prefs.cards,
      matchStartEnd: prefs.matchStartEnd,
      articles: prefs.articles,
      quickNotes: prefs.quickNotes,
    },
    await currentAccessToken(),
  );
  try {
    localStorage.setItem(PUSH_ENDPOINT_KEY, subscription.endpoint);
  } catch {
    /* ignora */
  }
  return subscription;
}

export async function disablePush(): Promise<void> {
  if (!isPushSupported()) return;
  const subscription = await getSubscription();
  const endpoint = subscription?.endpoint ?? localStorage.getItem(PUSH_ENDPOINT_KEY);
  if (subscription) await subscription.unsubscribe();
  if (endpoint) {
    try {
      await unsubscribePush(endpoint);
    } catch {
      /* backend pode já ter removido */
    }
  }
  try {
    localStorage.removeItem(PUSH_ENDPOINT_KEY);
  } catch {
    /* ignora */
  }
}

export async function getPushEndpoint(): Promise<string | null> {
  if (!isPushSupported()) return null;
  const subscription = await getSubscription();
  return subscription?.endpoint ?? localStorage.getItem(PUSH_ENDPOINT_KEY);
}

/** Reenvia as preferências atuais ao backend (quando já há subscription). */
export async function syncPushPrefs(prefs: UserNotificationPreferences): Promise<void> {
  const subscription = await getSubscription();
  if (!subscription) return;
  await subscribePush(
    subscription,
    {
      goals: prefs.goals,
      cards: prefs.cards,
      matchStartEnd: prefs.matchStartEnd,
      articles: prefs.articles,
      quickNotes: prefs.quickNotes,
    },
    await currentAccessToken(),
  );
}

/* ---------------- seguidos (localStorage) ---------------- */

const FOLLOWED_MATCHES_KEY = 'ns-followed-matches';
const FOLLOWED_TEAMS_KEY = 'ns-followed-teams';

function loadStringList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveStringList(key: string, values: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(values));
  } catch {
    /* ignora */
  }
}

export function loadFollowedMatches(): string[] {
  return loadStringList(FOLLOWED_MATCHES_KEY);
}

export function saveFollowedMatches(ids: string[]): void {
  saveStringList(FOLLOWED_MATCHES_KEY, ids);
}

export function loadFollowedTeams(): string[] {
  return loadStringList(FOLLOWED_TEAMS_KEY);
}

export function saveFollowedTeams(names: string[]): void {
  saveStringList(FOLLOWED_TEAMS_KEY, names);
}
