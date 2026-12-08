import { useEffect, useMemo, useState } from 'react';
import { Bell, CalendarDays, Goal, Newspaper } from 'lucide-react';
import type { AppNotification } from '../types';
import { getNotifications } from '../lib/api';
import { useAuth } from '../lib/auth';
import { dateGroupLabel, timeAgo } from '../lib/format';
import EmptyState from './EmptyState';

type NotifTab = 'goals' | 'starts' | 'news';

const TABS: Array<{ key: NotifTab; label: string; icon: typeof Goal }> = [
  { key: 'goals', label: 'Gols', icon: Goal },
  { key: 'starts', label: 'Início', icon: CalendarDays },
  { key: 'news', label: 'Notícias', icon: Newspaper },
];

/** Gols = gol + cartão; Início = início/fim de jogo; Notícias = matéria, nota e avisos. */
function tabOf(n: AppNotification): NotifTab {
  switch (n.type) {
    case 'GOAL':
    case 'CARD':
      return 'goals';
    case 'MATCH_START':
    case 'MATCH_END':
      return 'starts';
    default:
      return 'news';
  }
}

function notificationHref(n: AppNotification): string | null {
  if (n.matchId) return `/jogo/${encodeURIComponent(String(n.matchId))}`;
  if (n.articleSlug) return `/noticias/${encodeURIComponent(n.articleSlug)}`;
  return null;
}

/**
 * Timeline de notificações (Shortcut): abas internas Gols/Início/
 * Notícias + linhas com avatar + frase + hora + agrupador "Hoje".
 * Usa só as notificações reais de `GET /api/notifications`.
 */
export default function NotificationsPanel() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<NotifTab>('goals');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getNotifications();
        if (active) setNotifications(data);
      } catch {
        if (active) setError('Não foi possível carregar as notificações.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(() => {
    const c: Record<NotifTab, number> = { goals: 0, starts: 0, news: 0 };
    for (const n of notifications) c[tabOf(n)] += 1;
    return c;
  }, [notifications]);

  const visible = useMemo(
    () =>
      notifications
        .filter((n) => tabOf(n) === tab)
        .sort((a, b) => b.timestamp - a.timestamp),
    [notifications, tab],
  );

  const grouped = useMemo(() => {
    const groups = new Map<string, AppNotification[]>();
    for (const n of visible) {
      const label = dateGroupLabel(n.timestamp);
      const list = groups.get(label) ?? [];
      list.push(n);
      groups.set(label, list);
    }
    return Array.from(groups.entries());
  }, [visible]);

  return (
    <section className="notifications-timeline" aria-label="Notificações">
      <div className="notifications-timeline-head">
        <h2>Atividade</h2>
        {notifications.length > 0 && (
          <span className="notifications-count">
            {notifications.filter((n) => !n.read).length} novas
          </span>
        )}
      </div>

      {/* Sem inventar filtragem: o backend (/api/notifications) devolve
          o histórico do portal, sem separar por usuário. Quando logado,
          mostramos só o estado da conta. */}
      {user && (
        <p className="notifications-account" role="note">
          Logado como {user.email} — este histórico é o do portal; o servidor ainda não separa as
          notificações por usuário.
        </p>
      )}

      <div className="segmented notifications-tabs" role="tablist" aria-label="Filtrar notificações">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`segmented-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            <t.icon size={14} /> {t.label}
            <span className="segmented-count">({counts[t.key]})</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-4 grid gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[62px] animate-pulse rounded bg-[#0C2E4E]" aria-hidden="true" />
          ))}
          <p className="mt-2 text-center text-[12px] text-[#8A8F98]">Carregando as notificações…</p>
        </div>
      ) : error ? (
        <p className="mt-4 border border-[#ff453a]/40 bg-[#ff453a]/10 px-3.5 py-3 text-[12px] text-[#FFD7D4]" role="status">
          {error}
        </p>
      ) : visible.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={
              tab === 'goals'
                ? 'Nenhum gol ainda'
                : tab === 'starts'
                  ? 'Nenhum jogo começou por aqui'
                  : 'Nenhuma notícia por aqui'
            }
            action={
              <a
                className="inline-flex items-center gap-2 bg-[#635BFF] px-4 py-3 text-[11px] font-extrabold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#7A73FF]"
                href="/meus-times"
              >
                <Bell size={14} /> Ativar alertas dos meus times
              </a>
            }
          >
            {tab === 'goals'
              ? 'Os gols dos jogos que você acompanha aparecem aqui assim que acontecerem. Ative o alerta do seu time para não perder nenhum.'
              : tab === 'starts'
                ? 'Quando um jogo dos seus times começar ou terminar, o aviso aparece aqui.'
                : 'Matérias e notas rápidas publicadas pela redação aparecem aqui.'}
          </EmptyState>
        </div>
      ) : (
        grouped.map(([label, list]) => (
          <div className="notifications-group" key={label}>
            <h3 className="feed-group-label">{label}</h3>
            <ul className="notifications-list">
              {list.map((n) => {
                const href = notificationHref(n);
                const inner = (
                  <>
                    <span className="notifications-avatar" aria-hidden="true">
                      {tab === 'goals' ? <Goal size={15} /> : tab === 'starts' ? <CalendarDays size={15} /> : <Newspaper size={15} />}
                    </span>
                    <span className="notifications-text">
                      <span className="notifications-title">
                        {!n.read && <i className="notifications-unread" aria-label="Não lida" />}
                        {n.title}
                      </span>
                      <span className="notifications-message">{n.message}</span>
                      <span className="notifications-time">{timeAgo(n.timestamp)}</span>
                    </span>
                    {n.minute ? <span className="notifications-minute">{n.minute}</span> : null}
                  </>
                );
                return (
                  <li key={String(n.id)}>
                    {href ? (
                      <a href={href} className="notifications-row">
                        {inner}
                      </a>
                    ) : (
                      <div className="notifications-row">{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
