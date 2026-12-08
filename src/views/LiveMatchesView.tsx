import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Radio, RefreshCw, Search } from 'lucide-react';
import type { Match } from '../types';
import { getLiveMatches } from '../lib/api';
import { isLive } from '../lib/format';
import { Empty, MatchCard, SkeletonCard } from '../components/ui';

export default function LiveMatchesView() {
  const [live, setLive] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [league, setLeague] = useState('TODAS');
  const [query, setQuery] = useState('');

  const fetchLive = async () => {
    try {
      const data = await getLiveMatches();
      setLive(data.filter(isLive));
      setError('');
    } catch (e) {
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

  const tournaments = useMemo(
    () => Array.from(new Set(live.map((m) => m.tournament?.name || 'Outras'))).sort(),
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

  return (
    <>
      <div className="page-intro">
        <span className="eyebrow">
          <Radio size={13} style={{ verticalAlign: -1, marginRight: 6 }} /> Atualização automática a cada 15 segundos
        </span>
        <h1>Futebol ao vivo</h1>
        <p>
          Placares, status e partidas em andamento. {live.length > 0 ? `${live.length} ${live.length === 1 ? 'jogo' : 'jogos'} acontecendo agora.` : ''}
        </p>
      </div>

      <div className="live-feed-head">
        <i /> PARTIDAS EM ANDAMENTO
        <small>
          {live.length} jogos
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

      {live.length > 0 && (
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
        <div className="match-grid">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtered.length === 0 ? (
        <Empty>Nenhuma partida ao vivo agora. Consulte o calendário para ver os próximos jogos.</Empty>
      ) : (
        <div className="match-grid">
          {filtered.map((m) => (
            <MatchCard key={String(m.id)} match={m} />
          ))}
        </div>
      )}

      <a className="btn btn-ghost" href="/calendario" style={{ marginTop: 22 }}>
        <CalendarDays size={15} /> Abrir calendário
      </a>
    </>
  );
}
