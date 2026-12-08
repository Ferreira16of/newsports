// New Sports — testes da migração localStorage → conta (fase 2).
// Cobre lib/account.ts com um cliente Supabase mockado (sem rede e
// sem env vars): união de times, preferências, idempotência e falha
// quando as tabelas ainda não existem (nada é marcado como migrado).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { UserNotificationPreferences } from '../types.js';
import {
  hasMigrated,
  loadAccountData,
  loadAccountPrefs,
  loadAccountTeams,
  migrateLocalToAccount,
  saveAccountPrefs,
  saveAccountTeams,
  teamKey,
} from './account.js';
import { DEFAULT_PREFS } from './push.js';

/* localStorage em memória (node:test não tem DOM). */
class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  clear(): void {
    this.map.clear();
  }
}
const storage = new MemoryStorage();
(globalThis as Record<string, unknown>).localStorage = storage;

type Row = Record<string, unknown>;

interface FakeStore {
  teams: Array<{ user_id: string; team_key: string; team_name: string }>;
  prefs: Map<string, Row>;
}

function newStore(): FakeStore {
  return { teams: [], prefs: new Map() };
}

/**
 * Mock mínimo do SupabaseClient: só o encadeamento usado por
 * account.ts (from/select/eq/delete/insert/upsert/maybeSingle). O
 * builder é "thenable" para o `await` do select/delete funcionar.
 */
function createFakeClient(store: FakeStore, failTables: string[] = []): SupabaseClient {
  const makeBuilder = (table: string) => {
    let op: 'select' | 'delete' | null = null;
    let eqCol = '';
    let eqVal: unknown;
    const builder = {
      select(_cols?: string) {
        op = 'select';
        return builder;
      },
      eq(col: string, val: unknown) {
        eqCol = col;
        eqVal = val;
        return builder;
      },
      delete() {
        op = 'delete';
        return builder;
      },
      async insert(rows: Row[]) {
        if (failTables.includes(table)) return { data: null, error: new Error('relation does not exist') };
        if (table === 'user_teams') {
          for (const r of rows)
            store.teams.push({
              user_id: String(r.user_id),
              team_key: String(r.team_key),
              team_name: String(r.team_name),
            });
        }
        return { data: rows, error: null };
      },
      async upsert(row: Row, _opts?: unknown) {
        if (failTables.includes(table)) return { data: null, error: new Error('relation does not exist') };
        if (table === 'user_prefs') store.prefs.set(String(row.user_id), { ...row });
        return { data: row, error: null };
      },
      async maybeSingle() {
        if (failTables.includes(table)) return { data: null, error: new Error('relation does not exist') };
        if (table === 'user_prefs') {
          return { data: store.prefs.get(String(eqVal)) ?? null, error: null };
        }
        return { data: null, error: null };
      },
      then(resolve: (v: unknown) => void, reject?: (e: unknown) => void) {
        try {
          if (failTables.includes(table)) {
            return resolve({ data: null, error: new Error('relation does not exist') });
          }
          if (op === 'delete' && table === 'user_teams') {
            store.teams = store.teams.filter((t) => String((t as Row)[eqCol]) !== String(eqVal));
            return resolve({ data: null, error: null });
          }
          if (op === 'select' && table === 'user_teams') {
            const data = store.teams.filter((t) => String((t as Row)[eqCol]) === String(eqVal));
            return resolve({ data, error: null });
          }
          return resolve({ data: [], error: null });
        } catch (e) {
          if (reject) reject(e);
        }
      },
    };
    return builder;
  };
  return { from: (table: string) => makeBuilder(table) } as unknown as SupabaseClient;
}

const USER = 'user-1';

function seedLocal(teams: string[], prefs: UserNotificationPreferences | null): void {
  storage.clear();
  if (teams.length) storage.setItem('ns-followed-teams', JSON.stringify(teams));
  if (prefs) storage.setItem('ns-push-prefs', JSON.stringify(prefs));
}

describe('migrateLocalToAccount', () => {
  it('migra times e preferências locais e marca como migrado (idempotente)', async () => {
    const store = newStore();
    const client = createFakeClient(store);
    seedLocal(['Palmeiras', 'Flamengo'], { ...DEFAULT_PREFS, sound: true });

    const result = await migrateLocalToAccount(client, USER);
    assert.deepEqual(result, { teamsMigrated: 2, prefsMigrated: true });
    assert.equal(hasMigrated(USER), true);
    assert.deepEqual((await loadAccountTeams(client, USER)).sort(), ['Flamengo', 'Palmeiras']);
    // sound não tem coluna na tabela — volta ao padrão (false).
    assert.equal((await loadAccountPrefs(client, USER))?.goals, true);
    assert.equal((await loadAccountPrefs(client, USER))?.sound, false);

    // Segunda chamada não refaz nada.
    const again = await migrateLocalToAccount(client, USER);
    assert.deepEqual(again, { teamsMigrated: 0, prefsMigrated: false });
    assert.equal(store.teams.length, 2);
  });

  it('faz união com os times que já estavam na conta, sem duplicar', async () => {
    const store = newStore();
    const client = createFakeClient(store);
    await saveAccountTeams(client, USER, ['Flamengo']);
    seedLocal(['Palmeiras', 'Flamengo'], null);

    const result = await migrateLocalToAccount(client, USER);
    assert.equal(result.teamsMigrated, 1);
    assert.equal(result.prefsMigrated, false);
    assert.deepEqual((await loadAccountTeams(client, USER)).sort(), ['Flamengo', 'Palmeiras']);
    assert.equal(await loadAccountPrefs(client, USER), null);
  });

  it('não cria linha de preferências quando o usuário nunca escolheu nenhuma', async () => {
    const store = newStore();
    const client = createFakeClient(store);
    seedLocal(['Palmeiras'], null);
    const result = await migrateLocalToAccount(client, USER);
    assert.equal(result.prefsMigrated, false);
    assert.equal(store.prefs.size, 0);
  });

  it('se as tabelas não existem, falha sem marcar como migrado', async () => {
    const store = newStore();
    const client = createFakeClient(store, ['user_teams', 'user_prefs']);
    seedLocal(['Palmeiras'], { ...DEFAULT_PREFS });
    await assert.rejects(() => migrateLocalToAccount(client, USER));
    assert.equal(hasMigrated(USER), false);
  });
});

describe('persistência da conta', () => {
  it('save/load de times substitui a lista (delete + insert)', async () => {
    const store = newStore();
    const client = createFakeClient(store);
    await saveAccountTeams(client, USER, ['Palmeiras', 'Flamengo']);
    await saveAccountTeams(client, USER, ['Corinthians']);
    assert.deepEqual(await loadAccountTeams(client, USER), ['Corinthians']);
    await saveAccountTeams(client, USER, []);
    assert.deepEqual(await loadAccountTeams(client, USER), []);
  });

  it('save/load de preferências mapeia notify_kickoff/notify_news (schema real 002)', async () => {
    const store = newStore();
    const client = createFakeClient(store);
    assert.equal(await loadAccountPrefs(client, USER), null);
    await saveAccountPrefs(client, USER, { ...DEFAULT_PREFS, matchStartEnd: false, articles: false, quickNotes: false });
    const prefs = await loadAccountPrefs(client, USER);
    assert.equal(prefs?.matchStartEnd, false);
    assert.equal(prefs?.quickNotes, false);
    // articles e quickNotes compartilham a coluna notify_news (OU na escrita).
    assert.equal(prefs?.articles, false);
    assert.equal(prefs?.goals, true);
    const row = store.prefs.get(USER);
    assert.equal(row?.notify_kickoff, false);
    assert.equal(row?.notify_news, false);
    assert.equal(row?.push_enabled, true);
    assert.equal('cards' in (row ?? {}), false);
  });

  it('teamKey gera slug estável e saveAccountTeams grava team_key', async () => {
    assert.equal(teamKey('São Paulo'), 'sao-paulo');
    assert.equal(teamKey('Atlético-MG'), 'atletico-mg');
    assert.equal(teamKey('Real Madrid'), 'real-madrid');
    const store = newStore();
    const client = createFakeClient(store);
    await saveAccountTeams(client, USER, ['São Paulo']);
    assert.equal(store.teams[0]?.team_key, 'sao-paulo');
    assert.equal(store.teams[0]?.team_name, 'São Paulo');
  });

  it('loadAccountData migra e lê da conta, com flag prefsFromAccount', async () => {
    const store = newStore();
    const client = createFakeClient(store);
    seedLocal(['Palmeiras'], { ...DEFAULT_PREFS, goals: false });
    const data = await loadAccountData(client, USER);
    assert.deepEqual(data.teams, ['Palmeiras']);
    assert.equal(data.prefs.goals, false);
    assert.equal(data.prefsFromAccount, true);

    // Sem linha de prefs na conta, volta o padrão/local e a flag é false.
    const store2 = newStore();
    const client2 = createFakeClient(store2);
    seedLocal([], null);
    const data2 = await loadAccountData(client2, 'user-2');
    assert.deepEqual(data2.teams, []);
    assert.equal(data2.prefs.goals, true);
    assert.equal(data2.prefsFromAccount, false);
  });
});
