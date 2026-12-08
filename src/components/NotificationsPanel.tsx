import { useEffect, useMemo, useState } from 'react';
import { Bell, BellRing, CalendarDays, Goal, Megaphone, Newspaper } from 'lucide-react';
import type { AppNotification } from '../types';
import { getNotifications } from '../lib/api';
import { timeAgo } from '../lib/format';
import EmptyState from './EmptyState';

type NotifTab = 'goals' | 'starts' | 'news';

const TABS: Array<{ key: NotifTab; label: string; icon: typeof Goal }> = [
  { key: 'goals', label: 'Gols', icon: Goal },
  { key: 'starts', label: 'Início de jogo', icon: CalendarDays },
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
 * Painel de notificações com abas (Loom): Gols / Início de jogo /
 * Notícias, com estados vazios com explicação + ação. Usa só as
 * notificações reais de `GET /api/notifications` — nada é inventado.
 *
 * NÃO montado em nenhuma rota ainda: `App.tsx` e `MyTeamsView.tsx`
 * são do trabalhador A. Para exibir, montar este componente em
 * "Meus times" (abaixo do interruptor de push) ou numa rota própria.
 */
export default function NotificationsPanel() {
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
    () => notifications.filter((n) => tabOf(n) === tab),
    [notifications, tab],
  );

  return (
    <section className="rounded-xl border border-white/10 bg-[#0D1738] p-5 text-[#F7F8F8]" aria-label="Notificações">
      <div className="flex items-center gap-2">
        <BellRing size={16} className="text-[#7A73FF]" />
        <h2 className="m-0 font-sans text-[18px] font-extrabold uppercase text-white">Notificações</h2>
        {notifications.length > 0 && (
          <span className="rounded-full bg-[#635BFF] px-2 py-0.5 font-mono text-[11px] font-extrabold text-white">
            {notifications.filter((n) => !n.read).length} novas
          </span>
        )}
      </div>

      <div className="mt-4 flex gap-5 overflow-x-auto border-b border-white/10" role="tablist" aria-label="Filtrar notificações">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 bg-transparent px-0.5 py-2.5 text-[12px] font-extrabold uppercase tracking-[0.05em] transition-colors ${
              tab === t.key
                ? 'border-[#635BFF] text-[#F7F8F8]'
                : 'border-transparent text-[#8A8F98] hover:text-[#D0D6E0]'
            }`}
            onClick={() => setTab(t.key)}
            role="tab"
            aria-selected={tab === t.key}
            type="button"
          >
            <t.icon size={14} /> {t.label}
            <span className="font-mono text-[11px] text-[#8A8F98]">({counts[t.key]})</span>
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
        <ul className="m-0 mt-2 list-none p-0">
          {visible.map((n) => {
            const href = notificationHref(n);
            const inner = (
              <>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-2 text-[13px] font-bold leading-snug text-[#F7F8F8]">
                    {!n.read && (
                      <i className="h-2 w-2 shrink-0 rounded-full bg-[#7A73FF]" aria-label="Não lida" />
                    )}
                    {n.title}
                  </span>
                  <span className="text-[13px] leading-snug text-[#D0D6E0]">{n.message}</span>
                  <span className="font-mono text-[11px] text-[#8A8F98]">{timeAgo(n.timestamp)}</span>
                </span>
                {n.minute ? (
                  <span className="shrink-0 border border-white/15 bg-[#0C2E4E] px-2 py-1 font-mono text-[12px] font-extrabold text-[#9ECBFF]">
                    {n.minute}
                  </span>
                ) : null}
              </>
            );
            return (
              <li key={String(n.id)} className="border-b border-white/10 last:border-b-0">
                {href ? (
                  <a href={href} className="flex items-start gap-3 rounded-md px-2 py-3.5 transition-colors hover:bg-white/[0.04]">
                    {inner}
                  </a>
                ) : (
                  <div className="flex items-start gap-3 px-2 py-3.5">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="mb-0 mt-4 flex items-center gap-2 text-[11px] text-[#8A8F98]">
        <Megaphone size={13} className="text-[#7A73FF]" />
        Continue acompanhando:
        <a href="/ao-vivo" className="font-bold text-[#7A73FF] transition-colors hover:text-[#9ECBFF]">
          ver os jogos ao vivo →
        </a>
      </p>
    </section>
  );
}
