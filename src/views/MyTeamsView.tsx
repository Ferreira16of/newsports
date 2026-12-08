import { useEffect, useMemo, useState } from 'react';
import { Bell, BellOff, LogOut, Plus, Search, Send } from 'lucide-react';
import type { Match, UserNotificationPreferences } from '../types';
import { errorMessage, followPushTeam, getAdminToken, getCalendar, sendTestPush } from '../lib/api';
import { todayStr } from '../lib/format';
import { PUSH_PREFS_KEY } from '../lib/push';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/useTheme';
import {
  loadAccountData,
  saveAccountPrefs,
  saveAccountTeams,
  saveAccountTheme,
} from '../lib/account';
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
import { Empty, SkeletonRow } from '../components/ui';
import ChecklistCard, { type ChecklistStep } from '../components/ChecklistCard';
import MatchSummaryPanel from '../components/MatchSummaryPanel';
import NotificationsPanel from '../components/NotificationsPanel';
import ScoreRow from '../components/ScoreRow';
import SettingsNav, { type SettingsSection } from '../components/SettingsNav';
import TeamFollowRow from '../components/TeamFollowRow';
import ThemeSelector from '../components/ThemeSelector';
import TodayNumbers from '../components/TodayNumbers';
import WidgetHeading from '../components/WidgetHeading';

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

/**
 * Página de configurações (Fibery + Plane/Todoist): nav própria
 * (desktop) / abas (mobile), checklist de primeiros passos, "Hoje" no
 * topo com linhas densas, lista de times com switch, linhas de ajuste
 * e timeline de notificações.
 *
 * O ao vivo vem do App (única fonte de verdade, a mesma da sidebar e
 * do /ao-vivo) via prop — a view NÃO busca ao vivo por conta própria:
 * numa falha transitória o fetch próprio zerava a seção "Hoje"
 * enquanto a sidebar mantinha os jogos (mesmo bug do defeito 4).
 */
export default function MyTeamsView({ live }: { live: Match[] }) {
  const { user, authAvailable, accessToken, signOut } = useAuth();
  const [section, setSection] = useState<SettingsSection>(() =>
    window.location.hash === '#notificacoes' ? 'activity' : 'teams',
  );
  const [followedTeams, setFollowedTeams] = useState<string[]>(() => loadFollowedTeams());
  const [prefs, setPrefs] = useState<UserNotificationPreferences>(() => loadPrefs());
  const [accountStatus, setAccountStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [testBusy, setTestBusy] = useState(false);
  const [testMsg, setTestMsg] = useState('');
  const [prefsChosen, setPrefsChosen] = useState(() => {
    try {
      return localStorage.getItem(PUSH_PREFS_KEY) !== null;
    } catch {
      return false;
    }
  });
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMsg, setPushMsg] = useState('');
  const [search, setSearch] = useState('');
  const [customTeam, setCustomTeam] = useState('');
  const [addingTeam, setAddingTeam] = useState(false);
  const [calToday, setCalToday] = useState<Match[]>([]);
  const [loadingDay, setLoadingDay] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  // Tema (§9.2): o seletor desta página usa o mesmo hook da top bar;
  // a troca espelha na conta logada (user_prefs.theme).
  const { choice: themeChoice, setChoice: setThemeChoice } = useTheme((c) => {
    if (user && supabase) void saveAccountTheme(supabase, user.id, c).catch(() => undefined);
  });

  // "Hoje" = calendário de hoje + ao vivo do App (prop), sem duplicar
  // por id. Como a prop muda a cada refresh do App, a mescla é um
  // useMemo: a seção acompanha o mesmo ao vivo da sidebar sem fetch.
  const dayMatches = useMemo(() => {
    const byId = new Map<string, Match>();
    for (const m of [...live, ...calToday]) byId.set(String(m.id), m);
    return Array.from(byId.values());
  }, [live, calToday]);

  // Sino da top bar → aba Atividade (hash #notificacoes).
  useEffect(() => {
    const sync = () => {
      if (window.location.hash === '#notificacoes') setSection('activity');
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  // Logado: a conta vira a fonte de times + preferências. A primeira
  // leitura migra o localStorage para a conta (lib/account.ts) e depois
  // lê de lá; sem login, tudo continua local como antes.
  useEffect(() => {
    if (!user || !supabase) return;
    let active = true;
    setAccountStatus('loading');
    loadAccountData(supabase, user.id)
      .then(({ teams, prefs: accountPrefs, prefsFromAccount }) => {
        if (!active) return;
        setFollowedTeams(teams);
        setPrefs(accountPrefs);
        if (prefsFromAccount) setPrefsChosen(true);
        setAccountStatus('ready');
      })
      .catch(() => {
        if (active) setAccountStatus('error');
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const cal = await getCalendar(todayStr()).catch(() => [] as Match[]);
        if (!active) return;
        setCalToday(cal);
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

  const followedList = useMemo(
    () => allTeams.filter((t) => followedTeams.includes(t.name)),
    [allTeams, followedTeams],
  );
  const unfollowedList = useMemo(
    () => allTeams.filter((t) => !followedTeams.includes(t.name)),
    [allTeams, followedTeams],
  );

  const toggleTeam = async (name: string) => {
    const isFollowing = followedTeams.includes(name);
    const updated = isFollowing ? followedTeams.filter((t) => t !== name) : [...followedTeams, name];
    setFollowedTeams(updated);
    saveFollowedTeams(updated);
    if (user && supabase) {
      void saveAccountTeams(supabase, user.id, updated).catch(() => {
        /* conta fora do ar: o local segue como fonte */
      });
    }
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
    setPrefsChosen(true);
    if (user && supabase) {
      void saveAccountPrefs(supabase, user.id, next).catch(() => {
        /* conta fora do ar: o local segue como fonte */
      });
    }
    void syncPushPrefs(next).catch(() => undefined);
  };

  const handleTestPush = async () => {
    setTestBusy(true);
    setTestMsg('');
    try {
      const { sent } = await sendTestPush(accessToken ?? undefined);
      setTestMsg(
        sent > 0
          ? `Notificação de teste enviada para ${sent} inscrição(ões) push.`
          : 'Nenhuma inscrição de push encontrada para enviar o teste. Ative as notificações neste navegador primeiro.',
      );
    } catch (err) {
      setTestMsg(errorMessage(err, 'Não foi possível enviar a notificação de teste. Tente novamente.'));
    } finally {
      setTestBusy(false);
    }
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

  const showChecklist = followedTeams.length === 0 || !pushOn;
  const steps: ChecklistStep[] = [
    {
      key: 'follow',
      label: 'Siga seu primeiro time',
      desc: 'Escolha um time para ver os jogos dele aqui',
      done: followedTeams.length > 0,
      actionLabel: 'Escolher time',
    },
    {
      key: 'push',
      label: 'Ative as notificações',
      desc: 'Receba gols em tempo real, mesmo com o site fechado',
      done: pushOn,
      actionLabel: 'Ativar',
    },
    {
      key: 'prefs',
      label: 'Escolha o que receber',
      desc: 'Gols, cartões, início de jogo, notícias e notas',
      done: prefsChosen,
      actionLabel: 'Escolher',
    },
  ];
  const handleStep = (key: string) => {
    if (key === 'push') void handleTogglePush();
    else if (key === 'prefs') setSection('alerts');
    else setSection('teams');
  };

  const addCustomTeam = () => {
    const name = customTeam.trim();
    if (name && !followedTeams.includes(name)) void toggleTeam(name);
    setCustomTeam('');
    setAddingTeam(false);
  };

  return (
    <div className="settings-layout">
      <SettingsNav active={section} onChange={setSection} />

      <div className="settings-content">
        {section === 'teams' && (
          <>
            {/* Conta: entrada do login + estado da migração. */}
            <section className="account-card" aria-label="Sua conta">
              {user ? (
                <>
                  <div>
                    <h2>Sua conta</h2>
                    <p>
                      {user.email} — seus times e alertas ficam salvos na conta e valem em qualquer aparelho.
                      {accountStatus === 'loading' && ' Sincronizando com a conta...'}
                      {accountStatus === 'error' &&
                        ' Não foi possível sincronizar com a conta agora — seus dados continuam salvos neste navegador.'}
                    </p>
                  </div>
                  <button className="btn btn-ghost" type="button" onClick={() => void signOut()}>
                    <LogOut size={15} /> Sair
                  </button>
                </>
              ) : authAvailable ? (
                <>
                  <div>
                    <h2>Sua conta</h2>
                    <p>Entre para salvar seus times e alertas na conta e usá-los em qualquer aparelho.</p>
                  </div>
                  <a className="btn btn-primary" href="/entrar?next=/meus-times">
                    Entrar
                  </a>
                </>
              ) : (
                <div>
                  <h2>Sua conta</h2>
                  <p>Login indisponível no momento — seus times continuam salvos só neste navegador.</p>
                </div>
              )}
            </section>

            {showChecklist && <ChecklistCard steps={steps} onStep={handleStep} />}

            {/* Linha de ajuste de tema (§9.2): no topo da aba Seus times. */}
            <section className="settings-prefs" aria-label="Aparência">
              <div className="setting-row">
                <span>
                  <b>Tema</b>
                  <small>Claro, escuro ou igual ao do sistema — vale em todo o site</small>
                </span>
                <ThemeSelector choice={themeChoice} onChange={setThemeChoice} />
              </div>
            </section>

            {/* "Hoje" primeiro: jogos de hoje dos times seguidos como linhas densas. */}
            <section className="settings-today" aria-label="Jogos de hoje dos seus times">
              <WidgetHeading eyebrow="Hoje" title={`Jogos dos seus times${loadingDay ? '' : ` (${followedDayMatches.length})`}`} />
              <TodayNumbers
                liveNow={followedDayMatches.filter((m) => live.some((l) => String(l.id) === String(m.id))).length}
                todayTotal={loadingDay ? undefined : calToday.length}
                followedToday={loadingDay ? undefined : followedDayMatches.length}
              />
              {loadingDay ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  <SkeletonRow />
                  <SkeletonRow />
                </div>
              ) : followedDayMatches.length === 0 ? (
                <Empty title="Nenhum jogo dos seus times hoje" action={<a className="btn btn-primary" href="/calendario">Ver todos os jogos de hoje</a>}>
                  Siga um time abaixo para ver as partidas dele aqui — ou confira o calendário completo do dia.
                </Empty>
              ) : (
                followedDayMatches.map((m) => <ScoreRow key={String(m.id)} match={m} onOpen={setSelectedMatch} />)
              )}
            </section>

            <section className="settings-teams" aria-label="Seus times">
              <WidgetHeading eyebrow="Seguir e deixar de seguir" title={`Seus times (${followedTeams.length})`} />
              <label className="search-field settings-search">
                <Search size={15} />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar time..." aria-label="Buscar time" />
              </label>

              {followedList.length > 0 && (
                <>
                  <h3 className="settings-list-label">Seguindo ({followedList.length})</h3>
                  {followedList.map((t) => (
                    <TeamFollowRow key={t.name} name={t.name} logo={t.logo} state={t.state} followed onToggle={() => void toggleTeam(t.name)} />
                  ))}
                </>
              )}

              <h3 className="settings-list-label">Todos os times</h3>
              {unfollowedList.map((t) => (
                <TeamFollowRow key={t.name} name={t.name} logo={t.logo} state={t.state} followed={false} onToggle={() => void toggleTeam(t.name)} />
              ))}
              {allTeams.length === 0 && (
                <Empty title="Nenhum time encontrado" action={<a className="btn btn-primary" href="/calendario">Ver o calendário do dia</a>}>
                  Nenhum time corresponde a essa busca. Tente outro nome.
                </Empty>
              )}

              {/* "Adicionar outro time" como linha com "+" no fim da lista. */}
              {addingTeam ? (
                <form
                  className="team-add-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    addCustomTeam();
                  }}
                >
                  <input
                    autoFocus
                    value={customTeam}
                    onChange={(e) => setCustomTeam(e.target.value)}
                    placeholder="Nome do time..."
                    aria-label="Nome do time"
                  />
                  <button className="btn btn-primary" type="submit">
                    Seguir
                  </button>
                  <button className="btn btn-ghost" type="button" onClick={() => setAddingTeam(false)}>
                    Cancelar
                  </button>
                </form>
              ) : (
                <button type="button" className="team-add-row team-add-btn" onClick={() => setAddingTeam(true)}>
                  <Plus size={16} /> Adicionar outro time
                </button>
              )}
            </section>
          </>
        )}

        {section === 'alerts' && (
          <>
            {/* Push como cartão de status no topo. */}
            <section className="push-status-card" aria-label="Notificações push">
              <div>
                <h2>Notificações push</h2>
                <p>{pushOn ? 'Ativadas — você recebe gols e notícias em tempo real.' : 'Desativadas — ative para receber gols em tempo real, mesmo com o site fechado.'}</p>
              </div>
              <button className={`btn ${pushOn ? 'btn-ghost' : 'btn-primary'}`} onClick={handleTogglePush} disabled={pushBusy} type="button">
                {pushOn ? <BellOff size={15} /> : <Bell size={15} />}
                {pushBusy ? 'Aguarde...' : pushOn ? 'Desativar notificações' : 'Ativar notificações'}
              </button>
            </section>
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

            {/* Teste de push: POST /api/push/test com o token da conta. */}
            <section className="push-test-card" aria-label="Testar notificação">
              <div>
                <h2>Testar notificação</h2>
                <p>Envia uma notificação de teste para as inscrições push desta conta.</p>
              </div>
              <button
                className="btn btn-ghost"
                type="button"
                onClick={handleTestPush}
                disabled={testBusy || (!user && !getAdminToken())}
              >
                <Send size={15} />
                {testBusy ? 'Enviando...' : 'Enviar notificação de teste'}
              </button>
            </section>
            {testMsg && (
              <p className="inline-info" role="status" style={{ marginTop: 14 }}>
                {testMsg}
              </p>
            )}
            {!user && !getAdminToken() && (
              <p className="inline-info" style={{ marginTop: 14 }}>
                Entre na sua conta para enviar uma notificação de teste.
              </p>
            )}

            {/* Preferências como linhas de ajuste (Fibery). */}
            <section className="settings-prefs" aria-label="O que você quer receber">
              <WidgetHeading eyebrow="Alertas" title="O que você quer receber" />
              {PREF_ITEMS.map((item) => (
                <div className="setting-row" key={item.key}>
                  <span>
                    <b>{item.title}</b>
                    <small>{item.desc}</small>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs[item.key]}
                    aria-label={item.title}
                    className={`switch ${prefs[item.key] ? 'on' : ''}`}
                    onClick={() => updatePrefs({ ...prefs, [item.key]: !prefs[item.key] })}
                  >
                    <span aria-hidden="true" />
                  </button>
                </div>
              ))}
              <div className="setting-row">
                <span>
                  <b>Efeitos sonoros</b>
                  <small>Som de apito ao abrir o portal</small>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.sound}
                  aria-label="Efeitos sonoros"
                  className={`switch ${prefs.sound ? 'on' : ''}`}
                  onClick={() => updatePrefs({ ...prefs, sound: !prefs.sound })}
                >
                  <span aria-hidden="true" />
                </button>
              </div>
              <button className="settings-reset" type="button" onClick={() => updatePrefs({ ...DEFAULT_PREFS })}>
                Restaurar preferências padrão
              </button>
            </section>
          </>
        )}

        {section === 'activity' && <NotificationsPanel />}
      </div>

      <MatchSummaryPanel match={selectedMatch} onClose={() => setSelectedMatch(null)} />
    </div>
  );
}
