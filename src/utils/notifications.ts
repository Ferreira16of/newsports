import { AppNotification } from '../types';

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission {
  if (!isNotificationSupported()) return 'denied';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNotificationSupported()) return false;
  try {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  } catch (err) {
    console.warn('Error requesting notification permission:', err);
    return false;
  }
}

export function sendBrowserNotification(notif: AppNotification) {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return;
  }

  try {
    const options: NotificationOptions = {
      body: notif.message,
      icon: notif.imageUrl || '/logo-icon.png',
      badge: '/logo-icon.png',
      tag: notif.id
    };

    const n = new Notification(notif.title, options);
    n.onclick = () => {
      window.focus();
      if (notif.matchId) {
        window.location.hash = `#/jogo/${notif.matchId}`;
      } else if (notif.articleSlug) {
        window.location.hash = `#/noticias/${notif.articleSlug}`;
      }
    };
  } catch (err) {
    console.warn('Error sending browser notification:', err);
  }
}
