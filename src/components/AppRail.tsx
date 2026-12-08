import { CalendarDays, Heart, Home, Newspaper, PenLine, Radio, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Page } from '../lib/router';
import BrandLogo from './BrandLogo';

/** Rail de ícones 64px (desktop, Plane): NS no topo, 6 rotas, Redação no rodapé. */
export default function AppRail({
  page,
  liveCount,
}: {
  page: Page;
  liveCount: number;
}) {
  const items: Array<{ page: Page | Page[]; href: string; label: string; icon: LucideIcon; badge?: number }> = [
    { page: 'home', href: '/', label: 'Início', icon: Home },
    { page: ['live', 'match'], href: '/ao-vivo', label: 'Ao vivo', icon: Radio, badge: liveCount },
    { page: ['news', 'article'], href: '/noticias', label: 'Notícias', icon: Newspaper },
    { page: 'notes', href: '/notas', label: 'Notas', icon: Zap },
    { page: 'calendar', href: '/calendario', label: 'Calendário', icon: CalendarDays },
    { page: 'teams', href: '/meus-times', label: 'Meus times', icon: Heart },
  ];
  const isActive = (p: Page | Page[]) => (Array.isArray(p) ? p : [p]).includes(page);

  return (
    <nav className="app-rail" aria-label="Navegação principal">
      <a className="app-rail-brand" href="/" aria-label="New Sports — início">
        <BrandLogo height={30} alt="" />
      </a>
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className={`app-rail-item ${isActive(item.page) ? 'active' : ''}`}
          title={item.label}
          aria-label={item.label}
          aria-current={isActive(item.page) ? 'page' : undefined}
        >
          <item.icon size={20} />
          {item.badge ? <span className="app-rail-badge">{item.badge > 99 ? '99+' : item.badge}</span> : null}
        </a>
      ))}
      <a href="/admin" className={`app-rail-item app-rail-admin ${page === 'admin' ? 'active' : ''}`} title="Redação" aria-label="Redação">
        <PenLine size={20} />
      </a>
    </nav>
  );
}
