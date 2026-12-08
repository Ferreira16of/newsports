import { useEffect, useMemo, useState } from 'react';
import { Bell, BellOff, Check, Heart, Plus, Search } from 'lucide-react';
import type { Match, UserNotificationPreferences } from '../types';
import { followPushTeam, getCalendar, getLiveMatches } from '../lib/api';
import { todayStr } from '../lib/format';
import {
  DEFAULT_PREFS,
  disablePush,
  enablePush,
  getPushEndpoint,
  getPushPermission,
  isPushSupported,
  loadFollowedTeams,
  loadPrefs,
  saveFollowedTeams,
  savePrefs,
  syncPushPrefs,
} from '../lib/push';
import { Empty, MatchCard, SkeletonCard, TeamLogo } from '../components/ui';
import NotificationsPanel from '../components/NotificationsPanel';

const POPULAR_CLUBS: Array<{ name: string; state: string; logo: string }> = [
  { name: 'Palmeiras', state: 'SP', logo: 'https://api.sofascore.app/api/v1/team/1963/image' },
  { name: 'Flamengo', state: 'RJ', logo: 'https://api.sofascore.app/api/v1/team/5981/image' },
  { name: 'Corinthians', state: 'SP', logo: 'https://api.sofascore.app/api/v1/team/1957/image' },
  { name: 'São Paulo', state: 'SP', logo: 'https://api.sofascore.app/api/v1/team/1981/image' },
  { name: 'Santos', state: 'SP', logo: 'https://api.sofascore.app/api/v1/team/1968/image' },
  { name: 'Grêmio', state: 'RS', logo: 'https://api.sofascore.app/api/v1/team/5926/image' },
  { name: 'Internacional', state: 'RS', logo: 'https://api.sofascore.app/api/v1/team/1966/image' },
  { name: 'Atlético-MG', state: 'MG', logo: 'https://api.sofascore.app/api/v1/team/1977/image' },
  { name: 'Cruzeiro', state: 'MG', logo: 'https://api.sofascore.app/api/v1/team/1954/image' },
  { name: 'Botafogo', state: 'RJ', logo: 'https://api.sofascore.app/api/v1/team/1958/image' },
  { name: 'Vasco', state: 'RJ', logo: 'https://api.sofascore.app/api/v1/team/1974/image' },
  { name: 'Fluminense', state: 'RJ', logo: 'https://api.sofascore.app/api/v1/team/1961/image' },
  { name: 'Bahia', state: 'BA', logo: 'https://api.sofascore.app/api/v1/team/1955/image' },
  { name: 'Fortaleza', state: 'CE', logo: 'https://api.sofascore.app/api/v1/team/2020/image' },
  { name: 'Real Madrid', state: 'ESP', logo: 'https://api.sofascore.app/api/v1/team/2829/image' },
  { name: 'Barcelona', state: 'ESP', logo: 'https://api.sofascore.app/api/v1/team/2817/image' },
  { name: 'Manchester City', state: 'ENG', logo: 'https://api.sofascore.app/api/v1/team/17/image' },
  { name: 'Liverpool', state: 'ENG', logo: 'https://api.sofascore.app/api/v1/team/44/image' },
  { name: 'Arsenal', state: 'ENG', logo: 'https://api.sofascore.app/api/v1/team/42/image' },
  { name: 'Bayern de Munique', state: 'GER', logo: 'https://api.sofascore.app/api/v1/team/2569/image' },
];

const PREF_ITEMS: Array<{
  key: keyof Omit<UserNotificationPreferences, 'enabled' | 'sound'>;
  title: string;
  desc: string;
}> = [
  { key: 'goals', title: 'Gols', desc: 'Alerta imediato quando seu time marcar' },
  { key: 'cards', title: 'Cartões', desc: 'Amarelos, vermelhos e expulsões' },
  { key: 'matchStartEnd', title: 'Início e fim de jogo', desc: 'Apito inicial e fim de partida' },
  { key: 'articles', title: 'Notícias', desc: 'Matérias novas sobre seus times' },
  { key: 'quickNotes', title: 'Notas rápidas', desc: 'Flashes do plantão esportivo' },
];

export default function MyTeamsView() {
  const [followedTeams, setFollowedTeams] = useState<string[]>(() => loadFollowedTeams());
  const [prefs, setPrefs] = useState<UserNotificationPreferences>(() => loadPrefs());
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMsg, setPushMsg] = useState('');
  const [search, setSearch] = useState('');
  const [customTeam, setCustomTeam] = useState('');
  const [dayMatches, setDayMatches] = useState<Match[]>([]);
  const [loadingDay, setLoadingDay] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [live, cal] = await Promise.all([
          getLiveMatches().catch(() => [] as Match[]),
          getCalendar(todayStr()).catch(() => [] as Match[]),
        ]);
        if (!active) return;
        const byId = new Map<string, Match>();
        for (const m of [...live, ...cal]) byId.set(String(m.id), m);
        setDayMatches(Array.from(byId.values()));
      } catch {
        /* times populares continuam disponíveis */
      } finally {
        if (active) setLoadingDay(false);
      }
      if (isPushSupported()) {
        const sub = await getPushEndpoint();
        if (active) setPushOn(Boolean(sub));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Times dos jogos de hoje/ao vivo, fora da lista popular
  const extraTeams = useMemo(() => {
    const known = new Set(POPULAR_CLUBS.map((c) => c.name.toLowerCase()));
    const map = new Map<string, { name: string; logo?: string }>();
    for (const m of dayMatches) {
      for (const t of [m.homeTeam, m.awayTeam]) {
        if (!t?.name) continue;
        const key = t.name.toLowerCase();
        if (known.has(key) || map.has(key)) continue;
        map.set(key, { name: t.name, logo: t.logo });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [dayMatches]);

  const allTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    const popular = POPULAR_CLUBS.map((c) => ({ name: c.name, state: c.state, logo: c.logo }));
    const extra = extraTeams.map((t) => ({ name: t.name, state: 'HOJE', logo: t.logo }));
    const all = [...popular, ...extra];
    if (!q) return all;
    return all.filter((t) => t.name.toLowerCase().includes(q));
  }, [search, extraTeams]);

  const toggleTeam = async (name: string) => {
    const isFollowing = followedTeams.includes(name);
    const updated = isFollowing ? followedTeams.filter((t) => t !== name) : [...followedTeams, name];
    setFollowedTeams(updated);
    saveFollowedTeams(updated);
    if (!isFollowing) {
      try {
        const endpoint = await getPushEndpoint();
        if (endpoint) await followPushTeam(endpoint, name);
      } catch {
        /* salvo localmente; o push sincroniza quando ativado */
      }
    }
  };

  const updatePrefs = (next: UserNotificationPreferences) => {
    setPrefs(next);
    savePrefs(next);
    void syncPushPrefs(next).catch(() => undefined);
  };

  const handleTogglePush = async () => {
    if (!isPushSupported()) {
      setPushMsg('Seu navegador não suporta notificações push.');
      return;
    }
    setPushBusy(true);
    setPushMsg('');
    try {
      if (pushOn) {
        await disablePush();
        setPushOn(false);
        setPushMsg('Notificações desativadas.');
      } else {
        const sub = await enablePush(prefs);
        if (sub) {
          setPushOn(true);
          setPushMsg('Notificações ativadas — você receberá gols e notícias em tempo real.');
          // Registra os times já seguidos no backend
          const endpoint = sub.endpoint;
          for (const team of followedTeams) {
            try {
              await followPushTeam(endpoint, team);
            } catch {
              /* segue sem bloquear */
            }
          }
        } else {
          setPushMsg(
            getPushPermission() === 'denied'
              ? 'Permissão negada no navegador. Libere as notificações nas configurações do site e tente de novo.'
              : 'Não foi possível ativar as notificações agora. Verifique se o servidor de push está configurado.',
          );
        }
      }
    } catch {
      setPushMsg('Não foi possível alterar as notificações agora. Tente novamente.');
    } finally {
      setPushBusy(false);
    }
  };

  const followedDayMatches = dayMatches.filter(
    (m) => followedTeams.includes(m.homeTeam?.name ?? '') || followedTeams.includes(m.awayTeam?.name ?? ''),
  );

  return (
    <div style={{ maxWidth: 960, margin: '0 auto' }}>
      <div className="page-intro">
        <span className="eyebrow">
          <Heart size={13} style={{ verticalAlign: -1, marginRight: 6 }} /> Central de times &amp; preferências
        </span>
        <h1>Meus times</h1>
        <p>Escolha os seus times do coração para receber notificações personalizadas de gols, cartões e notícias.</p>
      </div>

      <div className="admin-panel" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ fontSize: 18 }}>Notificações push</h2>
            <p className="panel-sub" style={{ margin: '4px 0 0' }}>
              Receba gols e notícias em tempo real, mesmo com o site fechado.
            </p>
          </div>
          <button className={`btn ${pushOn ? 'btn-ghost' : 'btn-primary'}`} onClick={handleTogglePush} disabled={pushBusy} type="button">
            {pushOn ? <BellOff size={15} /> : <Bell size={15} />}
            {pushBusy ? 'Aguarde...' : pushOn ? 'Desativar notificações' : 'Ativar notificações'}
          </button>
        </div>
        {pushMsg && (
          <p className="inline-info" role="status" style={{ marginTop: 14 }}>
            {pushMsg}
          </p>
        )}
        {!isPushSupported() && (
          <p className="inline-alert" style={{ marginTop: 14 }}>
            Este navegador não suporta notificações push.
          </p>
        )}
      </div>

      <div style={{ marginBottom: 24 }}>
        <NotificationsPanel />
      </div>

      <div className="admin-panel" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 18 }}>O que você quer receber</h2>
        <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
          {PREF_ITEMS.map((item) => (
            <label className="pref-row" key={item.key}>
              <span>
                <b>{item.title}</b>
                <small>{item.desc}</small>
              </span>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => updatePrefs({ ...prefs, [item.key]: e.target.checked })}
              />
            </label>
          ))}
          <label className="pref-row">
            <span>
              <b>Efeitos sonoros</b>
              <small>Som de apito ao abrir o portal</small>
            </span>
            <input type="checkbox" checked={prefs.sound} onChange={(e) => updatePrefs({ ...prefs, sound: e.target.checked })} />
          </label>
        </div>
        <button
          className="btn btn-ghost"
          style={{ marginTop: 14 }}
          onClick={() => updatePrefs({ ...DEFAULT_PREFS })}
          type="button"
        >
          Restaurar preferências padrão
        </button>
      </div>

      <div className="admin-panel" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: 18 }}>Seus times ({followedTeams.length})</h2>
            <p className="panel-sub" style={{ margin: '4px 0 0' }}>
              Toque para seguir ou deixar de seguir. Times dos jogos de hoje aparecem com a marca HOJE.
            </p>
          </div>
          <form
            style={{ display: 'flex', gap: 8 }}
            onSubmit={(e) => {
              e.preventDefault();
              const name = customTeam.trim();
              if (name && !followedTeams.includes(name)) void toggleTeam(name);
              setCustomTeam('');
            }}
          >
            <input
              value={customTeam}
              onChange={(e) => setCustomTeam(e.target.value)}
              placeholder="Adicionar outro time..."
              aria-label="Adicionar outro time"
              style={{ padding: '10px 12px', background: 'var(--color-bg-deep)', border: '1px solid var(--color-border-strong)', color: 'var(--color-text)' }}
            />
            <button className="btn btn-primary" type="submit">
              <Plus size={14} /> Adicionar
            </button>
          </form>
        </div>

        <label className="search-field" style={{ marginTop: 18 }}>
          <Search size={15} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar time..." aria-label="Buscar time" />
        </label>

        {followedTeams.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {followedTeams.map((t) => (
              <button key={t} className="pill active" onClick={() => void toggleTeam(t)} type="button" title={`Deixar de seguir ${t}`}>
                {t} ✕
              </button>
            ))}
          </div>
        )}

        <div className="team-grid">
          {allTeams.map((club) => {
            const active = followedTeams.includes(club.name);
            return (
              <button
                key={club.name}
                className={`team-chip ${active ? 'active' : ''}`}
                onClick={() => void toggleTeam(club.name)}
                type="button"
                aria-pressed={active}
              >
                <TeamLogo name={club.name} logo={club.logo} />
                <b>{club.name}</b>
                {club.state && <small>{club.state}</small>}
                {active && <Check size={14} style={{ color: 'var(--color-accent-light)', flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
        {allTeams.length === 0 && (
          <Empty title="Nenhum time encontrado" action={<a className="btn btn-primary" href="/calendario">Ver o calendário do dia</a>}>
            Nenhum time corresponde a essa busca. Tente outro nome.
          </Empty>
        )}
      </div>

      <section>
        <div className="section-heading">
          <div>
            <span className="eyebrow">Hoje</span>
            <h2>Jogos dos seus times{loadingDay ? '' : ` (${followedDayMatches.length})`}</h2>
          </div>
        </div>
        {loadingDay ? (
          <div className="match-grid">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : followedDayMatches.length === 0 ? (
          <Empty title="Nenhum jogo dos seus times hoje" action={<a className="btn btn-primary" href="/calendario">Ver todos os jogos de hoje</a>}>
            Siga um time acima para ver as partidas dele aqui — ou confira o calendário completo do dia.
          </Empty>
        ) : (
          <div className="match-grid">
            {followedDayMatches.map((m) => (
              <MatchCard key={String(m.id)} match={m} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
