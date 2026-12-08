import { CalendarDays, Heart, Home, Newspaper, Radio } from 'lucide-react';
import type { Page } from '../lib/router';

/**
 * Barra inferior mobile: 5 abas (Início, Ao Vivo com selo de contagem,
 * Notícias, Calendário, Meus times), ativa em #635BFF, com
 * safe-area-inset-bottom.
 */
export default function BottomTabBar({
  page,
  liveCount,
}: {
  page: Page;
  liveCount: number;
}) {
  const tabs = [
    { page: 'home' as const, href: '/', label: 'Início', icon: Home },
    { page: 'live' as const, href: '/ao-vivo', label: 'Ao Vivo', icon: Radio, badge: liveCount },
    { page: 'news' as const, href: '/noticias', label: 'Notícias', icon: Newspaper },
    { page: 'calendar' as const, href: '/calendario', label: 'Calendário', icon: CalendarDays },
    { page: 'teams' as const, href: '/meus-times', label: 'Meus times', icon: Heart },
  ];
  const isActive = (p: string) => {
    if (p === 'live') return page === 'live' || page === 'match';
    if (p === 'news') return page === 'news' || page === 'article';
    return page === p;
  };

  return (
    <nav className="bottom-tab-bar" aria-label="Navegação principal">
      {tabs.map((t) => (
        <a
          key={t.href}
          href={t.href}
          className={`bottom-tab ${isActive(t.page) ? 'active' : ''}`}
          aria-current={isActive(t.page) ? 'page' : undefined}
        >
          <span className="bottom-tab-icon">
            <t.icon size={21} />
            {t.badge ? <span className="bottom-tab-badge">{t.badge > 99 ? '99+' : t.badge}</span> : null}
          </span>
          <span>{t.label}</span>
        </a>
      ))}
    </nav>
  );
}
