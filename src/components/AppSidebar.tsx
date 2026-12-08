import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, PenLine, Star, Trophy } from 'lucide-react';
import type { Match } from '../types';
import { getCalendar } from '../lib/api';
import { formatDateLong, todayStr } from '../lib/format';
import { loadFollowedTeams } from '../lib/push';
import type { ThemeChoice } from '../lib/theme';
import ThemeSelector from './ThemeSelector';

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
  liveLoading = false,
  collapsed,
  onToggle,
  themeChoice,
  onThemeChange,
}: {
  live: Match[];
  /** Primeiro carregamento do ao vivo ainda em curso: sem dado, sem "nenhum jogo". */
  liveLoading?: boolean;
  collapsed: boolean;
  onToggle: () => void;
  themeChoice?: ThemeChoice;
  onThemeChange?: (choice: ThemeChoice) => void;
}) {
  const competitions = new Map<string, number>();
  for (const m of live) {
    const name = m.tournament?.name || 'Outras';
    competitions.set(name, (competitions.get(name) ?? 0) + 1);
  }
  const sorted = Array.from(competitions.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));

  // FAVORITOS: times seguidos com a contagem de jogos DE HOJE (dado
  // real do calendário — não só ao vivo).
  const followedTeams = useMemo(() => loadFollowedTeams(), []);
  const [todayMatches, setTodayMatches] = useState<Match[]>([]);
  const [todayLoaded, setTodayLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const list = await getCalendar(todayStr());
        if (active) {
          setTodayMatches(list);
          setTodayLoaded(true);
        }
      } catch {
        /* mantém o último dado bom */
      }
    };
    void load();
    const timer = window.setInterval(load, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);
  const followedToday = useMemo(() => {
    const map = new Map<string, number>();
    for (const team of followedTeams) {
      const count = todayMatches.filter((m) => m.homeTeam?.name === team || m.awayTeam?.name === team).length;
      map.set(team, count);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));
  }, [followedTeams, todayMatches]);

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
        {live.length === 0 && (
          <span className="app-sidebar-empty">{liveLoading ? 'Carregando jogos ao vivo…' : 'Nenhum jogo ao vivo agora'}</span>
        )}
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
        <span className="app-sidebar-heading">Favoritos</span>
        {followedToday.length === 0 ? (
          <span className="app-sidebar-empty">
            <a href="/meus-times">Siga seus times em Meus times</a>
          </span>
        ) : (
          followedToday.map(([team, count]) => (
            <a key={team} href="/meus-times" className="app-sidebar-link">
              <Star size={13} /> {team}
              <b>{todayLoaded ? count : '—'}</b>
            </a>
          ))
        )}
      </div>

      <div className="app-sidebar-section">
        <span className="app-sidebar-heading">Redação</span>
        <a href="/admin" className="app-sidebar-link">
          <PenLine size={13} /> Publicar matéria
        </a>
      </div>

      <div className="app-sidebar-foot">
        {themeChoice && onThemeChange && <ThemeSelector choice={themeChoice} onChange={onThemeChange} label="Tema da sidebar" />}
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
