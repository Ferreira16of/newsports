import { useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, Zap } from 'lucide-react';
import type { Article, Match, QuickNote } from '../types';
import { getArticles, getLiveMatches, getNotes } from '../lib/api';
import { formatDateLong, isLive, timeAgo, todayStr } from '../lib/format';
import { ArticleCard, Empty, MatchCard, SectionHeading, SkeletonCard, TypoCover } from '../components/ui';

export default function HomeView() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [live, setLive] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Notícias e notas: carregam uma vez. Ao vivo: refresh a cada 15s.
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

  useEffect(() => {
    let active = true;
    const loadLive = async () => {
      try {
        const l = await getLiveMatches();
        if (active) setLive(l.filter(isLive));
      } catch {
        /* mantém o último placar */
      }
    };
    void loadLive();
    const timer = window.setInterval(loadLive, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const hero = articles.find((a) => a.featured) || articles[0];
  const numbered = articles.filter((a) => a.id !== hero?.id).slice(0, 4);
  const latest = articles.filter((a) => a.id !== hero?.id).slice(4, 10);

  return (
    <>
      <div className="edition-line">
        <span>
          <b>EDIÇÃO DIGITAL</b> · {formatDateLong(todayStr())}
        </span>
        <span>Jornalismo esportivo independente</span>
      </div>

      <section className="lead-grid">
        <div>
          {loading ? (
            <div className="skeleton" style={{ minHeight: 420 }} />
          ) : hero ? (
            <ArticleCard article={hero} featured />
          ) : (
            <div className="lead-empty">
              <span className="eyebrow">A notícia não para</span>
              <h1>
                O jogo
                <br />
                <em>acontece aqui.</em>
              </h1>
              <p>As principais histórias do esporte, os placares e cada lance que merece ser contado.</p>
              <a className="btn btn-primary" href="/noticias" style={{ marginTop: 16 }}>
                Explorar notícias <ArrowRight size={15} />
              </a>
            </div>
          )}
        </div>
        <aside className="top-stories">
          <div className="aside-title">
            <Zap size={15} /> EM DESTAQUE
          </div>
          {loading ? (
            <div className="skeleton" style={{ height: 260, marginTop: 16 }} />
          ) : numbered.length > 0 ? (
            numbered.map((a, i) => (
              <a className="side-story" href={`/noticias/${encodeURIComponent(a.slug)}`} key={a.id}>
                <b>0{i + 1}</b>
                <span className="side-thumb" aria-hidden="true">
                  {a.coverImage ? <img loading="lazy" src={a.coverImage} alt="" /> : <TypoCover article={a} showTitle={false} />}
                </span>
                <span>
                  <small>
                    {a.category} · {timeAgo(a.publishedAt)}
                  </small>
                  <strong>{a.title}</strong>
                </span>
                <ArrowRight size={14} />
              </a>
            ))
          ) : (
            <p style={{ fontSize: 12, color: 'var(--color-muted)', padding: '18px 0' }}>
              As próximas notícias e análises entram aqui. Acompanhe a cobertura do New Sports.
            </p>
          )}
          <a className="text-link" href="/noticias">
            Ver todas as notícias <ArrowRight size={14} />
          </a>
        </aside>
      </section>

      {error && <p className="inline-alert" role="status" style={{ marginTop: 20 }}>{error}</p>}

      <section className="content-section">
        <SectionHeading
          eyebrow="Cobertura minuto a minuto"
          title={
            <>
              Futebol <em>ao vivo</em>
            </>
          }
          linkHref="/ao-vivo"
          linkLabel="Todos os placares"
        />
        <div className="match-grid">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : live.length > 0 ? (
            live.slice(0, 3).map((m) => <MatchCard key={String(m.id)} match={m} />)
          ) : (
            <div className="schedule-callout">
              Sem partidas ao vivo neste momento. <a href="/calendario">Confira o calendário do dia →</a>
            </div>
          )}
        </div>
      </section>

      <section className="content-section">
        <SectionHeading
          eyebrow="Reportagens e análise"
          title="Últimas notícias"
          linkHref="/noticias"
          linkLabel="Ver todas"
        />
        <div className="article-grid">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : latest.length > 0 ? (
            latest.map((a) => <ArticleCard key={a.id} article={a} />)
          ) : (
            !loading && (
              <Empty
                title="Ainda não há notícias publicadas"
                action={
                  <a className="btn btn-primary" href="/calendario">
                    Ver o calendário do dia
                  </a>
                }
              >
                A redação está preparando a cobertura. Enquanto isso, confira os jogos do dia no calendário.
              </Empty>
            )
          )}
        </div>
      </section>

      <section className="notes-section">
        <div>
          <span className="eyebrow">Direto ao ponto</span>
          <h2>
            Notas <em>rápidas</em>
          </h2>
          <p>As atualizações que movimentam o esporte, sem perder tempo.</p>
          <a className="text-link" href="/notas">
            Mais notas <ArrowRight size={14} />
          </a>
        </div>
        <div>
          {notes.slice(0, 4).map((n) => (
            <article className="note-item" key={n.id}>
              <b>
                <Zap size={14} />
              </b>
              <div>
                <small>
                  {n.category} · {timeAgo(n.publishedAt)}
                </small>
                <p>{n.text}</p>
              </div>
            </article>
          ))}
          {!notes.length && !loading && (
            <Empty title="Nenhuma nota rápida por enquanto" action={<a className="btn btn-ghost" href="/noticias">Ler as últimas notícias</a>}>
              As atualizações curtas do plantão aparecem aqui assim que forem publicadas.
            </Empty>
          )}
        </div>
      </section>

      <section className="content-section">
        <SectionHeading
          eyebrow="Organize sua rodada"
          title="Calendário esportivo"
          linkHref="/calendario"
          linkLabel="Ver calendário"
        />
        <p className="schedule-callout">
          <CalendarDays size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
          Escolha qualquer data e consulte partidas, horários, competições e resultados.
        </p>
      </section>
    </>
  );
}
