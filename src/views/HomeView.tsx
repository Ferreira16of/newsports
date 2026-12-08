import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Zap } from 'lucide-react';
import type { Article, Match, QuickNote } from '../types';
import { getArticles, getCalendar, getNotes } from '../lib/api';
import { formatDateLong, greeting, isLive, timeAgo, todayStr } from '../lib/format';
import { buildHomeFeed } from '../lib/home';
import { navigate } from '../lib/router';
import CompetitionChips, { type ChipItem } from '../components/CompetitionChips';
import DayStrip, { type DayStripDay } from '../components/DayStrip';
import FeedTimeline from '../components/FeedTimeline';
import LiveHub from '../components/LiveHub';
import WidgetHeading from '../components/WidgetHeading';
import { Empty } from '../components/ui';

/** Chip de competição/categoria → filtro do feed (categoria de matéria ou notas). */
const CHIP_FILTERS: Record<string, { articleCategory?: Article['category']; notesOnly?: boolean }> = {
  'brasileirao': { articleCategory: 'Futebol Brasileiro' },
  'libertadores': { articleCategory: 'Libertadores' },
  'champions': { articleCategory: 'Champions League' },
  'selecao': { articleCategory: 'Seleção' },
  'mercado': { articleCategory: 'Mercado da Bola' },
  'notas': { notesOnly: true },
};

/**
 * Home. O ao vivo vem do App (única fonte de verdade, a mesma da
 * sidebar/rail/tab bar e do /ao-vivo) via prop — a view NÃO busca
 * ao vivo por conta própria: numa falha transitória o fetch próprio
 * zerava o hub enquanto a sidebar mantinha 5 jogos (defeito 4).
 */
export default function HomeView({ live }: { live: Match[] }) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [today, setToday] = useState<Match[]>([]);
  const [tomorrow, setTomorrow] = useState<Match[]>([]);
  const [dayCounts, setDayCounts] = useState<Record<string, { count: number; hasLive: boolean }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chip, setChip] = useState('todas');

  // Notícias e notas: carregam uma vez.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [a, n] = await Promise.all([
          getArticles().catch(() => [] as Article[]),
          getNotes().catch(() => [] as QuickNote[]),
        ]);
        if (!active) return;
        setArticles(a);
        setNotes(n);
      } catch {
        if (active) setError('Não foi possível carregar a página inicial. Tente recarregar.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Hoje/amanhã (calendário): refresh a cada 15s. O ao vivo NÃO é
  // buscado aqui — vem do App via prop (única fonte de verdade).
  useEffect(() => {
    let active = true;
    const loadMatches = async () => {
      try {
        const [t, tm] = await Promise.all([
          getCalendar(todayStr()).catch(() => [] as Match[]),
          getCalendar(todayStr(1)).catch(() => [] as Match[]),
        ]);
        if (!active) return;
        setToday(t);
        setTomorrow(tm);
      } catch {
        /* mantém o último placar */
      }
    };
    void loadMatches();
    const timer = window.setInterval(loadMatches, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  // Contagem de jogos dos próximos 7 dias (faixa de próximos jogos).
  useEffect(() => {
    let active = true;
    const days = Array.from({ length: 7 }, (_, i) => todayStr(i));
    void Promise.all(
      days.map((d) =>
        getCalendar(d)
          .then((list) => ({ date: d, count: list.length, hasLive: list.some(isLive) }))
          .catch(() => ({ date: d, count: 0, hasLive: false })),
      ),
    ).then((results) => {
      if (!active) return;
      const map: Record<string, { count: number; hasLive: boolean }> = {};
      for (const r of results) map[r.date] = { count: r.count, hasLive: r.hasLive };
      setDayCounts(map);
    });
    return () => {
      active = false;
    };
  }, []);

  const stripDays: DayStripDay[] = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const date = todayStr(i);
        return { date, count: dayCounts[date]?.count, hasLive: dayCounts[date]?.hasLive };
      }),
    [dayCounts],
  );

  // Círculos de competição: só competições com conteúdo real.
  const chipItems: ChipItem[] = useMemo(() => {
    const items: ChipItem[] = [{ key: 'todas', label: 'Todas', kind: 'all' }];
    const liveTournaments = new Set(live.map((m) => m.tournament?.name ?? ''));
    const articleCats = new Set(articles.map((a) => a.category));
    const add = (key: string, label: string, ok: boolean) => {
      if (ok) items.push({ key, label, kind: 'competition' });
    };
    add('brasileirao', 'Brasileirão', liveTournaments.has('Brasileirão') || articleCats.has('Futebol Brasileiro'));
    add('libertadores', 'Libertadores', liveTournaments.has('Libertadores') || articleCats.has('Libertadores'));
    add('champions', 'Champions', liveTournaments.has('Champions League') || articleCats.has('Champions League'));
    add('selecao', 'Seleção', liveTournaments.has('Seleção') || articleCats.has('Seleção'));
    add('mercado', 'Mercado', articleCats.has('Mercado da Bola'));
    if (notes.length > 0) items.push({ key: 'notas', label: 'Notas', kind: 'notes' });
    return items;
  }, [live, articles, notes]);

  const feedGroups = useMemo(() => {
    const filter = CHIP_FILTERS[chip];
    const filteredArticles = filter?.articleCategory
      ? articles.filter((a) => a.category === filter.articleCategory)
      : filter?.notesOnly
        ? []
        : articles;
    const filteredNotes = filter?.articleCategory ? [] : notes;
    return buildHomeFeed(filteredArticles, filteredNotes, 12);
  }, [articles, notes, chip]);

  const liveTournaments = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of live) {
      const name = m.tournament?.name || 'Outras';
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [live]);

  return (
    <div className="home-layout">
      <div className="home-main">
        {/* Saudação compacta (Plane): sem edition-line, sem linha de dado vivo separada. */}
        <header className="home-greeting">
          <h1>
            {greeting()}, torcedor
          </h1>
          <p>{formatDateLong(todayStr())}</p>
        </header>

        {error && (
          <p className="inline-alert" role="status">
            {error}
          </p>
        )}

        {/* LIVE HUB — primeiro e maior: o placar é o conteúdo principal. */}
        <LiveHub live={live} today={today} tomorrow={tomorrow} loading={loading} />

        {/* Fileira de círculos de competição (Eventbrite). */}
        <CompetitionChips items={chipItems} active={chip} onSelect={setChip} />

        {/* FEED ÚNICO cronológico com trilho de tempo. */}
        <section className="home-feed" aria-label="Últimas notícias e notas">
          <WidgetHeading eyebrow="Tudo em ordem cronológica" title="O que está acontecendo" />
          {loading ? (
            <div style={{ display: 'grid', gap: 8 }}>
              <div className="skeleton" style={{ height: 120 }} />
              <div className="skeleton" style={{ height: 120 }} />
              <div className="skeleton" style={{ height: 120 }} />
            </div>
          ) : feedGroups.length === 0 ? (
            <Empty
              title="Nada por aqui ainda"
              action={
                <a className="btn btn-primary" href="/noticias">
                  Ver as notícias
                </a>
              }
            >
              Nenhuma matéria ou nota corresponde a esse filtro no momento.
            </Empty>
          ) : (
            <FeedTimeline groups={feedGroups} />
          )}
          <div className="home-feed-more">
            <a className="text-link" href="/noticias">
              Ver todas as notícias <ArrowRight size={13} />
            </a>
            <a className="text-link" href="/notas">
              Ver todas as notas <ArrowRight size={13} />
            </a>
          </div>
        </section>

        {/* Faixa de próximos jogos (substitui o schedule-callout). */}
        <section className="home-days" aria-label="Próximos jogos">
          <WidgetHeading eyebrow="Próximos jogos" title="A rodada segue" />
          <DayStrip
            days={stripDays}
            selected={todayStr()}
            onSelect={(date) => navigate(`/calendario?data=${date}`)}
          />
        </section>
      </div>

      {/* Rail direito de widgets (desktop, sticky). */}
      <aside className="home-rail" aria-label="Widgets">
        <section className="widget">
          <WidgetHeading eyebrow="Próximos jogos" title="Sua semana" />
          <DayStrip
            days={stripDays.slice(0, 3)}
            selected={todayStr()}
            vertical
            onSelect={(date) => navigate(`/calendario?data=${date}`)}
          />
        </section>

        <section className="widget">
          <WidgetHeading eyebrow="Direto ao ponto" title="Plantão" linkHref="/notas" linkLabel="Mais notas" />
          {notes.length === 0 ? (
            <p className="widget-empty">Nenhuma nota rápida por enquanto.</p>
          ) : (
            <ul className="widget-notes">
              {notes.slice(0, 3).map((n) => (
                <li key={n.id}>
                  <a href="/notas">
                    <Zap size={13} aria-hidden="true" />
                    <span>
                      <small>
                        {n.category} · {timeAgo(n.publishedAt)}
                      </small>
                      <b>{n.text}</b>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="widget">
          <WidgetHeading eyebrow="Competições" title="Fixadas" linkHref="/ao-vivo" linkLabel="Ao vivo" />
          {liveTournaments.length === 0 ? (
            <p className="widget-empty">Nenhuma competição ao vivo agora.</p>
          ) : (
            <ul className="widget-list">
              {liveTournaments.map(([name, count]) => (
                <li key={name}>
                  <a href="/ao-vivo">
                    {name}
                    <b>
                      {count} {count === 1 ? 'jogo' : 'jogos'}
                    </b>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
