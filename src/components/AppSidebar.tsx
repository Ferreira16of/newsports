import { ChevronLeft, ChevronRight, PenLine, Trophy } from 'lucide-react';
import type { Match } from '../types';
import { formatDateLong, todayStr } from '../lib/format';

const NEWS_CATEGORIES = [
  'Futebol Brasileiro',
  'Internacional',
  'Mercado da Bola',
  'Champions League',
  'Libertadores',
  'Seleção',
  'Geral',
];

/**
 * Sidebar 240px colapsável (desktop, Plane; motion
 * beautifului-sidebar-nav, 280ms): AO VIVO (competições com contagem),
 * NOTÍCIAS (categorias), REDAÇÃO; rodapé com data/edição.
 */
export default function AppSidebar({
  live,
  collapsed,
  onToggle,
}: {
  live: Match[];
  collapsed: boolean;
  onToggle: () => void;
}) {
  const competitions = new Map<string, number>();
  for (const m of live) {
    const name = m.tournament?.name || 'Outras';
    competitions.set(name, (competitions.get(name) ?? 0) + 1);
  }
  const sorted = Array.from(competitions.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));

  return (
    <aside className={`app-sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="Navegação secundária">
      <button type="button" className="app-sidebar-collapse" onClick={onToggle} aria-label="Recolher sidebar">
        <ChevronLeft size={16} /> Recolher
      </button>

      <div className="app-sidebar-section">
        <span className="app-sidebar-heading">Ao vivo</span>
        <a href="/ao-vivo" className="app-sidebar-link">
          Todas as partidas
          {live.length > 0 && <b>{live.length}</b>}
        </a>
        {sorted.map(([name, count]) => (
          <a key={name} href="/ao-vivo" className="app-sidebar-link">
            <Trophy size={13} /> {name}
            <b>{count}</b>
          </a>
        ))}
        {live.length === 0 && <span className="app-sidebar-empty">Nenhum jogo ao vivo agora</span>}
      </div>

      <div className="app-sidebar-section">
        <span className="app-sidebar-heading">Notícias</span>
        {NEWS_CATEGORIES.map((cat) => (
          <a key={cat} href={`/noticias?category=${encodeURIComponent(cat)}`} className="app-sidebar-link">
            {cat}
          </a>
        ))}
      </div>

      <div className="app-sidebar-section">
        <span className="app-sidebar-heading">Redação</span>
        <a href="/admin" className="app-sidebar-link">
          <PenLine size={13} /> Publicar matéria
        </a>
      </div>

      <div className="app-sidebar-foot">
        <span>Edição digital — {formatDateLong(todayStr())}</span>
        <a href="#sobre">Sobre o New Sports</a>
      </div>
    </aside>
  );
}

export function SidebarExpandButton({ onToggle }: { onToggle: () => void }) {
  return (
    <button type="button" className="app-sidebar-expand" onClick={onToggle} aria-label="Expandir sidebar">
      <ChevronRight size={16} />
    </button>
  );
}
