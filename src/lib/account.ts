import type { SupabaseClient } from '@supabase/supabase-js';
import type { UserNotificationPreferences } from '../types';
import { DEFAULT_PREFS, loadFollowedTeams, loadPrefs, PUSH_PREFS_KEY } from './push';
import { isThemeChoice, type ThemeChoice } from './theme';

/**
 * Dados da conta (tabelas da migration 002_auth_tables.sql, já aplicada,
 * com RLS para as próprias linhas do usuário):
 *
 * - `user_teams`: colunas `user_id` (uuid) + `team_key` (text, slug do
 *   nome, unique por usuário) + `team_name` (text) — um time por linha.
 * - `user_prefs`: uma linha por usuário, `user_id` (uuid, PK) + 4
 *   colunas booleanas: `push_enabled`, `notify_goals`, `notify_kickoff`,
 *   `notify_news` + `updated_at`.
 *
 * Mapeamento das preferências locais (7 campos) para as 4 colunas:
 * enabled → push_enabled, goals → notify_goals, matchStartEnd →
 * notify_kickoff, articles/quickNotes → notify_news (as duas viram
 * "notícias"). `cards` e `sound` NÃO têm coluna — voltam ao padrão ao
 * ler da conta; o espelho em localStorage continua guardando tudo.
 *
 * Sem login, tudo continua em localStorage (push.ts). Logado, a conta
 * é a fonte; o localStorage fica como espelho local (offline / antes
 * da migração). Se as tabelas ainda não existirem, as funções lançam
 * erro e quem chama mantém o comportamento local — nada quebra.
 */

/** Slug estável do nome do time, para a coluna `team_key`. */
export function teamKey(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const migratedKey = (userId: string): string => `ns-account-migrated-${userId}`;

export function hasMigrated(userId: string): boolean {
  try {
    return localStorage.getItem(migratedKey(userId)) === '1';
  } catch {
    return false;
  }
}

function markMigrated(userId: string): void {
  try {
    localStorage.setItem(migratedKey(userId), '1');
  } catch {
    /* armazenamento indisponível */
  }
}

function hasLocalPrefs(): boolean {
  try {
    return localStorage.getItem(PUSH_PREFS_KEY) !== null;
  } catch {
    return false;
  }
}

function toRow(userId: string, prefs: UserNotificationPreferences): Record<string, unknown> {
  return {
    user_id: userId,
    push_enabled: prefs.enabled,
    notify_goals: prefs.goals,
    notify_kickoff: prefs.matchStartEnd,
    notify_news: prefs.articles || prefs.quickNotes,
    updated_at: new Date().toISOString(),
  };
}

function fromRow(row: Record<string, unknown>): UserNotificationPreferences {
  const news = row.notify_news !== undefined ? Boolean(row.notify_news) : DEFAULT_PREFS.articles;
  return {
    ...DEFAULT_PREFS,
    enabled: row.push_enabled !== undefined ? Boolean(row.push_enabled) : DEFAULT_PREFS.enabled,
    goals: row.notify_goals !== undefined ? Boolean(row.notify_goals) : DEFAULT_PREFS.goals,
    // cards e sound não têm coluna na tabela — ficam no padrão.
    matchStartEnd: row.notify_kickoff !== undefined ? Boolean(row.notify_kickoff) : DEFAULT_PREFS.matchStartEnd,
    articles: news,
    quickNotes: news,
  };
}

export async function loadAccountTeams(client: SupabaseClient, userId: string): Promise<string[]> {
  const { data, error } = await client.from('user_teams').select('team_name').eq('user_id', userId);
  if (error) throw error;
  const rows = (data ?? []) as Array<{ team_name?: unknown }>;
  return rows.map((r) => String(r.team_name ?? '')).filter(Boolean);
}

export async function saveAccountTeams(client: SupabaseClient, userId: string, teams: string[]): Promise<void> {
  const { error: delError } = await client.from('user_teams').delete().eq('user_id', userId);
  if (delError) throw delError;
  if (teams.length === 0) return;
  const { error } = await client
    .from('user_teams')
    .insert(teams.map((team_name) => ({ user_id: userId, team_key: teamKey(team_name), team_name })));
  if (error) throw error;
}

export async function loadAccountPrefs(
  client: SupabaseClient,
  userId: string,
): Promise<UserNotificationPreferences | null> {
  const { data, error } = await client.from('user_prefs').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return fromRow(data as Record<string, unknown>);
}

export async function saveAccountPrefs(
  client: SupabaseClient,
  userId: string,
  prefs: UserNotificationPreferences,
): Promise<void> {
  const { error } = await client.from('user_prefs').upsert(toRow(userId, prefs), { onConflict: 'user_id' });
  if (error) throw error;
}

/* ---------------- tema (migração 003, coluna `theme` em user_prefs) ---------------- */

/**
 * Lê o tema da conta (a mesma linha de `user_prefs`). `select('*')`
 * não quebra quando a coluna ainda não existe (a linha só não traz o
 * campo) — sem a 003 aplicada, devolve null e o tema fica só em
 * localStorage, sem erro.
 */
export async function loadAccountTheme(client: SupabaseClient, userId: string): Promise<ThemeChoice | null> {
  const { data, error } = await client.from('user_prefs').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  const theme = (data as Record<string, unknown> | null)?.theme;
  return isThemeChoice(theme) ? theme : null;
}

/**
 * Salva o tema na conta (upsert na linha de `user_prefs`, sem tocar
 * nas colunas de preferências). Se a coluna não existir (003 não
 * aplicada), o upsert falha e quem chama ignora — o localStorage
 * continua sendo a fonte.
 */
export async function saveAccountTheme(client: SupabaseClient, userId: string, theme: ThemeChoice): Promise<void> {
  const { error } = await client
    .from('user_prefs')
    .upsert({ user_id: userId, theme, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw error;
}

export interface MigrationResult {
  /** Quantos times locais foram enviados para a conta (união com os da conta). */
  teamsMigrated: number;
  /** Se as preferências locais foram enviadas para a conta. */
  prefsMigrated: boolean;
}

/**
 * Primeira entrada (login/signup): migra o que está em localStorage
 * para a conta, sem apagar nada. Times = união (conta ∪ local);
 * preferências = as locais só se o usuário já tinha escolhido alguma
 * (chave existe); senão a conta fica como está. Idempotente: roda uma
 * vez por usuário/aparelho (flag em localStorage) e, se falhar (ex.:
 * tabelas ainda não criadas), não marca — tenta de novo no próximo login.
 */
export async function migrateLocalToAccount(client: SupabaseClient, userId: string): Promise<MigrationResult> {
  if (hasMigrated(userId)) return { teamsMigrated: 0, prefsMigrated: false };
  const localTeams = loadFollowedTeams();
  const localPrefsChosen = hasLocalPrefs();
  const localPrefs = localPrefsChosen ? loadPrefs() : null;

  const accountTeams = await loadAccountTeams(client, userId);
  const merged = Array.from(new Set([...accountTeams, ...localTeams]));
  let teamsMigrated = 0;
  if (localTeams.some((t) => !accountTeams.includes(t))) {
    await saveAccountTeams(client, userId, merged);
    teamsMigrated = localTeams.filter((t) => !accountTeams.includes(t)).length;
  }

  let prefsMigrated = false;
  if (localPrefs) {
    await saveAccountPrefs(client, userId, localPrefs);
    prefsMigrated = true;
  }

  markMigrated(userId);
  return { teamsMigrated, prefsMigrated };
}

export interface AccountData {
  teams: string[];
  prefs: UserNotificationPreferences;
  /** true quando a linha de preferências já existia na conta. */
  prefsFromAccount: boolean;
  /** Tema salvo na conta (migração 003); null sem linha ou sem coluna. */
  theme: ThemeChoice | null;
}

/**
 * Garante a migração (se ainda não feita) e lê times + preferências
 * da conta. Sem linha de preferências na conta, usa o localStorage
 * (que pode ser só o padrão) como ponto de partida.
 */
export async function loadAccountData(client: SupabaseClient, userId: string): Promise<AccountData> {
  await migrateLocalToAccount(client, userId);
  const [teams, prefs, theme] = await Promise.all([
    loadAccountTeams(client, userId),
    loadAccountPrefs(client, userId),
    loadAccountTheme(client, userId).catch(() => null as ThemeChoice | null),
  ]);
  return { teams, prefs: prefs ?? loadPrefs(), prefsFromAccount: prefs !== null, theme };
}
