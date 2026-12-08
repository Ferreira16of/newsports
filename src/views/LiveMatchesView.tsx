import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Radio, RefreshCw, Search, Trophy } from 'lucide-react';
import type { Match } from '../types';
import { getLiveMatches } from '../lib/api';
import { isLive, updatedAgoLabel } from '../lib/format';
import { Empty, LiveMatchRow, SkeletonRow, competitionColor } from '../components/ui';

export default function LiveMatchesView() {
  const [live, setLive] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [league, setLeague] = useState('TODAS');
  const [query, setQuery] = useState('');
  // Instante da última atualização bem-sucedida — alimenta o selo "Atualizado há X s".
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  // Relógio local só para o selo envelhecer sem novo fetch.
  const [now, setNow] = useState(() => Date.now());

  const fetchLive = async () => {
    try {
      const data = await getLiveMatches();
      setLive(data.filter(isLive));
      setLastUpdated(Date.now());
      setError('');
    } catch (e) {
      // Mantém o último placar na tela; nunca zera a lista por erro de rede.
      setError(e instanceof Error ? e.message : 'Não foi possível carregar os jogos ao vivo.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void fetchLive();
    const timer = window.setInterval(fetchLive, 15000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, []);

  const tournaments = useMemo(
    () => Array.from(new Set(live.map((m) => m.tournament?.name || 'Outras'))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [live],
  );

  const filtered = live.filter((m) => {
    const okLeague = league === 'TODAS' || (m.tournament?.name || 'Outras') === league;
    const q = query.trim().toLowerCase();
    const okSearch =
      !q ||
      m.homeTeam?.name.toLowerCase().includes(q) ||
      m.awayTeam?.name.toLowerCase().includes(q) ||
      (m.tournament?.name ?? '').toLowerCase().includes(q);
    return okLeague && okSearch;
  });

  // Agrupa por competição real (quando a fonte traz o nome); sem nome, cai em "Outras".
  const grouped = useMemo(() => {
    const groups = new Map<string, Match[]>();
    for (const m of filtered) {
      const name = m.tournament?.name || 'Outras';
      const list = groups.get(name) ?? [];
      list.push(m);
      groups.set(name, list);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  }, [filtered]);

  const hasLive = live.length > 0;

  return (
    <>
      <div className="page-intro">
        <span className="eyebrow">
          <Radio size={13} style={{ verticalAlign: -1, marginRight: 6 }} /> Atualização automática a cada 15 segundos
        </span>
        <h1>Futebol ao vivo</h1>
        <p>
          Placares, status e partidas em andamento.
          {!loading && hasLive ? ` ${live.length} ${live.length === 1 ? 'jogo' : 'jogos'} acontecendo agora.` : ''}
        </p>
      </div>

      {/* Placar em painel navy denso (Mixpanel + Eraser): selo de atualização,
          segmentos por competição, linhas com minuto em destaque. */}
      <section className="scoreboard">
        <div className="scoreboard-head">
          <span className="live-pill">
            <i /> AO VIVO
          </span>
          <h2>Partidas em andamento</h2>
          <small>
            {loading ? (
              'Carregando placares…'
            ) : hasLive ? (
              <>
                {live.length} {live.length === 1 ? 'jogo' : 'jogos'} · {updatedAgoLabel(lastUpdated, now)}
              </>
            ) : (
              'Nenhum jogo ao vivo agora'
            )}
            <button
              className="icon-button"
              aria-label="Atualizar placares"
              onClick={() => {
                setRefreshing(true);
                void fetchLive();
              }}
              type="button"
            >
              <RefreshCw size={15} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
            </button>
          </small>
        </div>

        {!loading && hasLive && (
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center', marginBottom: 20 }}>
            <div className="pill-row" role="group" aria-label="Filtrar por competição" style={{ flex: 1 }}>
              <button className={`pill ${league === 'TODAS' ? 'active' : ''}`} onClick={() => setLeague('TODAS')}>
                Todas ({live.length})
              </button>
              {tournaments.map((t) => (
                <button key={t} className={`pill ${league === t ? 'active' : ''}`} onClick={() => setLeague(t)}>
                  {t}
                </button>
              ))}
            </div>
            <label className="search-field" style={{ marginBottom: 0, maxWidth: 280, flex: '1 1 220px' }}>
              <Search size={15} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filtrar time ou liga..." aria-label="Filtrar time ou liga" />
            </label>
          </div>
        )}

        {error && (
          <p className="inline-alert" role="status">
            {error}
          </p>
        )}

        {loading ? (
          <div style={{ display: 'grid', gap: 8 }}>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </div>
        ) : !hasLive ? (
          <Empty
            title="Nenhuma partida ao vivo agora"
            action={
              <a className="btn btn-primary" href="/calendario">
                <CalendarDays size={15} /> Ver o calendário do dia
              </a>
            }
          >
            Não há jogos em andamento neste momento. O placar volta a se mexer assim que a próxima partida começar.
          </Empty>
        ) : filtered.length === 0 ? (
          <Empty
            title="Nada por aqui com esses filtros"
            action={
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => {
                  setLeague('TODAS');
                  setQuery('');
                }}
              >
                Limpar filtros
              </button>
            }
          >
            Nenhum jogo ao vivo corresponde à competição ou à busca atual.
          </Empty>
        ) : (
          grouped.map(([name, matches]) => (
            <section
              className="live-group"
              key={name}
              aria-label={name}
              style={{ '--group-color': competitionColor(name) } as React.CSSProperties}
            >
              <h3>
                <Trophy size={15} /> {name}
                <small>
                  {matches.length} {matches.length === 1 ? 'jogo' : 'jogos'}
                </small>
              </h3>
              {matches.map((m) => (
                <LiveMatchRow key={String(m.id)} match={m} />
              ))}
            </section>
          ))
        )}
      </section>

      <a className="btn btn-ghost" href="/calendario" style={{ marginTop: 22 }}>
        <CalendarDays size={15} /> Abrir calendário
      </a>
    </>
  );
}
