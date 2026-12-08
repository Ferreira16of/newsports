import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Zap } from 'lucide-react';
import type { Article, Match, QuickNote } from '../types';
import { getArticles, getCalendar, getNotes } from '../lib/api';
import { buildCalendarMap, mergeCalendarMap } from '../lib/calendar';
import { formatDateLong, greeting, timeAgo, todayStr } from '../lib/format';
import { buildHomeFeed, selectPlantaoNotes } from '../lib/home';
import { weekWindow } from '../lib/dateNav';
import CompetitionChips, { type ChipItem } from '../components/CompetitionChips';
import FeedTimeline from '../components/FeedTimeline';
import LiveHub from '../components/LiveHub';
import MatchSummaryPanel from '../components/MatchSummaryPanel';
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
 * Home limpa (item 0 — redesign da home, 2026-12-08): a lista de jogos
 * É a home; todo o resto é apoio e não compete com ela. Um elemento
 * por função, sem duplicar informação em três lugares:
 *
 * - REMOVIDO `FeaturedStrip`: era os mesmos jogos ao vivo do hub,
 *   espremidos em 3 cartões lado a lado com o terceiro cortado na
 *   borda — o hub, logo abaixo, já mostra esses jogos com a linha v2.
 * - REMOVIDO "Sua semana" (`WeekList`): duplicava a faixa de 7 dias
 *   da DateNav (que já é a navegação por data) com outra contagem.
 * - REMOVIDO "Hoje em números" (`TodayNumbers`): duplicava as pílulas
 *   do hub (ao vivo/encerrados/próximos) e o contador do hub.
 * - REMOVIDA a seção "A rodada segue" (DayStrip no fim da página):
 *   terceira cópia da faixa semanal — a DateNav do hub já faz isso.
 *
 * O que fica, nesta ordem: saudação compacta → hub (abas + DateNav +
 * pílulas + grupos por liga) → círculos de competição (filtro do
 * feed) → feed único → rail com "Plantão" e "Competições fixadas".
 * Linhas v2, painel lateral, DateNav e temas: mantidos.
 */
export default function HomeView({ live }: { live: Match[] }) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [weekMaps, setWeekMaps] = useState<Record<string, Match[]>>({});
  const [hubDate, setHubDate] = useState(todayStr());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chip, setChip] = useState('todas');
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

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

  // Calendários da janela de 7 dias centrada na data do hub (contagens
  // da faixa e pontos do calendário mensal). Dia que FALHA mantém o
  // dado anterior (mergeCalendarMap) — falha não vira "0 jogos" e não
  // derruba a contagem que a DateNav mostra.
  useEffect(() => {
    let active = true;
    const days = weekWindow(hubDate);
    void Promise.all(
      days.map((d) =>
        getCalendar(d)
          .then((list) => ({ date: d, matches: list, ok: true as const }))
          .catch(() => ({ date: d, matches: [] as Match[], ok: false as const })),
      ),
    ).then((results) => {
      if (!active) return;
      setWeekMaps((prev) => (Object.keys(prev).length === 0 ? buildCalendarMap(results) : mergeCalendarMap(prev, results)));
    });
    return () => {
      active = false;
    };
  }, [hubDate]);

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

  // Plantão (item 7): só o que o feed não mostra — sem o mesmo conteúdo
  // duas vezes na página. Com notas mas todas já no feed, o widget some
  // (em vez de repetir o feed); sem notas, mantém o estado vazio.
  const plantaoNotes = useMemo(() => selectPlantaoNotes(notes, feedGroups), [notes, feedGroups]);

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

        {/* LIVE HUB v2 — primeiro e maior: a lista de jogos é a home. */}
        <LiveHub live={live} hubDate={hubDate} onHubDateChange={setHubDate} weekMaps={weekMaps} onOpenMatch={setSelectedMatch} />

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
      </div>

      {/* Rail direito de widgets (só ≥1280px, sticky): só apoio — Plantão
          e Competições fixadas. "Hoje em números" e "Sua semana" saíram
          (item 0): duplicavam pílulas/contador do hub e a faixa da DateNav. */}
      <aside className="home-rail" aria-label="Widgets">
        {(notes.length === 0 || plantaoNotes.length > 0) && (
          <section className="widget">
            <WidgetHeading eyebrow="Direto ao ponto" title="Plantão" linkHref="/notas" linkLabel="Mais notas" />
            {notes.length === 0 ? (
              <p className="widget-empty">Nenhuma nota rápida por enquanto.</p>
            ) : (
              <ul className="widget-notes">
                {plantaoNotes.slice(0, 3).map((n) => (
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
        )}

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

      <MatchSummaryPanel match={selectedMatch} onClose={() => setSelectedMatch(null)} />
    </div>
  );
}
