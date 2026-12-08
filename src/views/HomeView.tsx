import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Trophy, Zap } from 'lucide-react';
import type { Article, Match, QuickNote } from '../types';
import { getArticles, getLiveMatches, getNotes } from '../lib/api';
import { formatDateLong, formatDateTime, isLive, timeAgo, todayStr } from '../lib/format';
import { partitionHomeArticles } from '../lib/home';
import { ArticleCard, Empty, LiveMatchRow, SectionHeading, SkeletonCard, TypoCover } from '../components/ui';

/** Manchete com a palavra de impacto em azul (Linear/Stripe): a última
 * palavra do título real vai em `--color-accent-light`; nada é inventado. */
function HeroTitle({ title, slug }: { title: string; slug: string }) {
  const words = title.split(' ');
  if (words.length <= 1) {
    return (
      <a href={`/noticias/${encodeURIComponent(slug)}`}>
        <span className="hero-accent">{title}</span>
      </a>
    );
  }
  const last = words[words.length - 1];
  const rest = words.slice(0, -1).join(' ');
  return (
    <a href={`/noticias/${encodeURIComponent(slug)}`}>
      {rest} <span className="hero-accent">{last}</span>
    </a>
  );
}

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

  const { hero, numbered, latest } = partitionHomeArticles(articles);

  // Competições reais com jogos ao vivo — alimentam a faixa abaixo do hero.
  const liveTournaments = useMemo(
    () =>
      Array.from(
        new Set(live.map((m) => m.tournament?.name).filter((t): t is string => Boolean(t))),
      ).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [live],
  );

  return (
    <>
      <div className="edition-line">
        <span>
          <b>EDIÇÃO DIGITAL</b> · {formatDateLong(todayStr())}
        </span>
        <span>Jornalismo esportivo independente</span>
      </div>

      {/* Linha de dado vivo acima do hero (Stripe): contagem real, sem inventar. */}
      <p className="live-data-line">
        {loading ? (
          <span>Carregando placares…</span>
        ) : live.length > 0 ? (
          <>
            <i aria-hidden="true" />
            {live.length} {live.length === 1 ? 'jogo ao vivo agora' : 'jogos ao vivo agora'}
            <span>· atualizado a cada 15 s</span>
          </>
        ) : (
          <span>Nenhum jogo ao vivo agora</span>
        )}
      </p>

      {/* Hero tipográfico estilo Linear/Stripe: manchete Inter 64px com a
          palavra de impacto em azul, chapéu, linha fina e capa embaixo. */}
      {loading ? (
        <div className="skeleton" style={{ minHeight: 420 }} />
      ) : hero ? (
        <section className="hero-article">
          <span className="hero-kicker">
            <span className="hero-dot" aria-hidden="true" />
            {hero.category} · Manchete do dia
          </span>
          <h1>
            <HeroTitle title={hero.title} slug={hero.slug} />
          </h1>
          {hero.subtitle && <p className="hero-subtitle">{hero.subtitle}</p>}
          <div className="hero-meta">
            <span>
              Por <b>{hero.author?.name || 'Redação New Sports'}</b>
            </span>
            <span className="hero-sep">·</span>
            <span>{formatDateTime(hero.publishedAt)}</span>
            {hero.readingTime ? (
              <>
                <span className="hero-sep">·</span>
                <span>{hero.readingTime} min de leitura</span>
              </>
            ) : null}
          </div>
          <a className="hero-cover" href={`/noticias/${encodeURIComponent(hero.slug)}`} aria-label={hero.title}>
            {hero.coverImage ? (
              <img src={hero.coverImage} alt="" />
            ) : (
              <TypoCover article={hero} showTitle={false} />
            )}
          </a>
        </section>
      ) : (
        <section className="hero-empty">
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
        </section>
      )}

      {/* Faixa de competições com jogos ao vivo (Stripe: faixa de logos).
          Só aparece com dado real — sem competição ao vivo, sem faixa. */}
      {liveTournaments.length > 0 && (
        <div className="comp-strip" aria-label="Competições com jogos ao vivo">
          {liveTournaments.map((t) => (
            <a className="comp-chip" href="/ao-vivo" key={t}>
              <Trophy size={13} /> {t}
            </a>
          ))}
        </div>
      )}

      {/* Lista numerada só existe quando há matérias além do hero — com 1
          matéria, nenhum bloco morto de "EM DESTAQUE" vazio. */}
      {!loading && numbered.length > 0 && (
        <section className="content-section" style={{ paddingTop: 28 }}>
          <SectionHeading eyebrow="As mais lidas da redação" title="Em destaque" linkHref="/noticias" linkLabel="Ver todas as notícias" />
          <div className="top-list">
            {numbered.map((a, i) => (
              <a className="top-item" href={`/noticias/${encodeURIComponent(a.slug)}`} key={a.id}>
                <b>0{i + 1}</b>
                <span>
                  <small>
                    {a.category} · {timeAgo(a.publishedAt)}
                  </small>
                  <strong>{a.title}</strong>
                  <span className="top-thumb" aria-hidden="true">
                    {a.coverImage ? <img loading="lazy" src={a.coverImage} alt="" /> : <TypoCover article={a} showTitle={false} />}
                  </span>
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {error && <p className="inline-alert" role="status" style={{ marginTop: 20 }}>{error}</p>}

      {/* Placar ao vivo EMOLDRADO logo abaixo do hero (Linear): painel navy
          com borda de brilho azul, linhas densas com minuto em destaque. */}
      <section className="content-section">
        <div className="scoreboard">
          <div className="scoreboard-head">
            <span className="live-pill">
              <i /> AO VIVO
            </span>
            <h2>Futebol ao vivo</h2>
            <small>
              {loading
                ? 'Carregando placares…'
                : live.length > 0
                  ? `${live.length} ${live.length === 1 ? 'jogo' : 'jogos'} · atualizado a cada 15 s`
                  : 'Nenhum jogo ao vivo agora'}
              <a className="text-link" href="/ao-vivo">
                Todos os placares <ArrowRight size={13} />
              </a>
            </small>
          </div>
          {loading ? (
            <div style={{ display: 'grid', gap: 8 }}>
              <div className="skeleton" style={{ height: 62 }} />
              <div className="skeleton" style={{ height: 62 }} />
              <div className="skeleton" style={{ height: 62 }} />
            </div>
          ) : live.length > 0 ? (
            live.slice(0, 5).map((m) => <LiveMatchRow key={String(m.id)} match={m} />)
          ) : (
            <Empty
              title="Sem partidas ao vivo neste momento"
              action={
                <a className="btn btn-primary" href="/calendario">
                  Ver o calendário do dia
                </a>
              }
            >
              O placar volta a se mexer assim que a próxima partida começar.
            </Empty>
          )}
        </div>
      </section>

      {/* Grade com cartões de tamanhos variados — só quando sobra matéria
          depois do hero e da lista numerada. */}
      {!loading && latest.length > 0 && (
        <section className="content-section">
          <SectionHeading eyebrow="Reportagens e análise" title="Últimas notícias" linkHref="/noticias" linkLabel="Ver todas" />
          <div className="article-grid">
            {latest.map((a, i) => (
              <ArticleCard key={a.id} article={a} wide={i === 0} />
            ))}
          </div>
        </section>
      )}
      {loading && (
        <section className="content-section">
          <SectionHeading eyebrow="Reportagens e análise" title="Últimas notícias" linkHref="/noticias" linkLabel="Ver todas" />
          <div className="article-grid">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </section>
      )}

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
        <SectionHeading eyebrow="Organize sua rodada" title="Calendário esportivo" linkHref="/calendario" linkLabel="Ver calendário" />
        <p className="schedule-callout">
          <CalendarDays size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
          Escolha qualquer data e consulte partidas, horários, competições e resultados.
        </p>
      </section>

    </>
  );
}
