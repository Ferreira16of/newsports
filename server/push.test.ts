// New Sports — testes do caminho de push (server/push.ts + server/auth.ts
// + rotas /api/push/*). Fixture em memória no lugar do Supabase e mock no
// lugar do envio web-push real: nenhum teste toca na rede do push.
// node:test + tsx — rode com `npm test`.
import { describe, it, afterEach, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import webpush from 'web-push';
import {
  __setPushSender,
  __setPushStore,
  configureVapid,
  fanout,
  followsMatch,
  prefsAllow,
  sendTestPush,
  vapidPublicKey,
  type PushPrefs,
  type PushSender,
  type PushStore,
  type PushSubscriptionRow,
} from './push.js';
import { getUserIdFromToken } from './auth.js';
import { app } from './app.js';
import type { AppNotification, Match } from '../src/types.js';

// Chaves VAPID válidas só para os testes (nunca as do .env).
const testVapid = webpush.generateVAPIDKeys();
process.env.VAPID_PUBLIC_KEY = testVapid.publicKey;
process.env.VAPID_PRIVATE_KEY = testVapid.privateKey;
process.env.VAPID_SUBJECT = 'mailto:test@newsports.local';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  __setPushStore(null);
  __setPushSender(null);
});

function sub(
  endpoint: string,
  userId: string | null,
  prefs: PushPrefs = {},
  followed_matches: string[] = [],
  followed_teams: string[] = [],
): PushSubscriptionRow {
  return {
    endpoint,
    p256dh: `p256dh-${endpoint}`,
    auth: `auth-${endpoint}`,
    prefs,
    followed_matches,
    followed_teams,
    user_id: userId,
  };
}

/** Store em memória (implementa PushStore) para os testes de fanout/endpoint. */
class MemoryStore implements PushStore {
  rows: PushSubscriptionRow[];
  removed: string[] = [];
  constructor(rows: PushSubscriptionRow[]) {
    this.rows = [...rows];
  }
  async list(userId?: string | null): Promise<PushSubscriptionRow[]> {
    if (typeof userId === 'string') return this.rows.filter((r) => r.user_id === userId);
    return [...this.rows];
  }
  async upsert(s: {
    endpoint: string;
    p256dh: string;
    auth: string;
    prefs: PushPrefs;
    userId?: string | null;
  }): Promise<PushSubscriptionRow> {
    const row: PushSubscriptionRow = {
      endpoint: s.endpoint,
      p256dh: s.p256dh,
      auth: s.auth,
      prefs: s.prefs,
      followed_matches: [],
      followed_teams: [],
      user_id: s.userId ?? null,
    };
    const i = this.rows.findIndex((r) => r.endpoint === s.endpoint);
    if (i >= 0) this.rows[i] = { ...this.rows[i], ...row };
    else this.rows.push(row);
    return row;
  }
  async remove(endpoint: string): Promise<void> {
    this.removed.push(endpoint);
    this.rows = this.rows.filter((r) => r.endpoint !== endpoint);
  }
}

/** Mock do envio web-push: registra os envios ou falha com statusCode. */
function mockSender(failWith: Record<string, number> = {}): {
  calls: Array<{ endpoint: string; payload: Record<string, unknown> }>;
  sender: PushSender;
} {
  const calls: Array<{ endpoint: string; payload: Record<string, unknown> }> = [];
  const sender: PushSender = async (s, payload) => {
    const status = failWith[s.endpoint];
    if (status) {
      const err = new Error(`HTTP ${status}`) as Error & { statusCode: number };
      err.statusCode = status;
      throw err;
    }
    calls.push({ endpoint: s.endpoint, payload: JSON.parse(payload) as Record<string, unknown> });
  };
  return { calls, sender };
}

const goalNotification = (matchId?: string | number): AppNotification => ({
  id: 'n-goal-1',
  type: 'GOAL',
  title: '⚽ GOOOL DO PALMEIRAS!',
  message: 'Palmeiras 1 x 0 Flamengo (23\')',
  timestamp: 1_700_000_000_000,
  matchId,
});

const fakeMatch = (): Match =>
  ({
    id: '123',
    externalId: '123',
    homeTeam: { name: 'Palmeiras' },
    awayTeam: { name: 'Flamengo' },
  }) as Match;

describe('vapid — chaves do ambiente', () => {
  it('vapidPublicKey devolve a chave do env', () => {
    assert.equal(vapidPublicKey(), testVapid.publicKey);
  });

  it('configureVapid true com chaves válidas', () => {
    assert.equal(configureVapid(), true);
  });

  it('configureVapid false sem chaves', () => {
    const pub = process.env.VAPID_PUBLIC_KEY;
    const priv = process.env.VAPID_PRIVATE_KEY;
    delete process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
    try {
      assert.equal(configureVapid(), false);
      assert.equal(vapidPublicKey(), null);
    } finally {
      process.env.VAPID_PUBLIC_KEY = pub;
      process.env.VAPID_PRIVATE_KEY = priv;
    }
  });
});

describe('prefsAllow — filtro de categoria', () => {
  it('categoria desativada bloqueia o tipo', () => {
    assert.equal(prefsAllow({ goals: false }, 'GOAL'), false);
    assert.equal(prefsAllow({ cards: false }, 'CARD'), false);
    assert.equal(prefsAllow({ articles: false }, 'NEW_ARTICLE'), false);
    assert.equal(prefsAllow({ quickNotes: false }, 'QUICK_NOTE'), false);
    assert.equal(prefsAllow({ matchStartEnd: false }, 'MATCH_START'), false);
    assert.equal(prefsAllow({ matchStartEnd: false }, 'SYSTEM'), false);
  });

  it('sem preferência explícita tudo é permitido (opt-in por categoria)', () => {
    assert.equal(prefsAllow({}, 'GOAL'), true);
    assert.equal(prefsAllow({}, 'NEW_ARTICLE'), true);
  });
});

describe('followsMatch — quem não segue nada recebe tudo da categoria', () => {
  it('sem seguidos, qualquer partida passa', () => {
    assert.equal(followsMatch(sub('e1', null), '123', fakeMatch()), true);
  });

  it('com seguidos, só a partida/time seguido passa', () => {
    const follower = sub('e1', null, {}, ['123'], []);
    assert.equal(followsMatch(follower, '123', fakeMatch()), true);
    assert.equal(followsMatch(follower, '999', fakeMatch()), false);
    const teamFollower = sub('e1', null, {}, [], ['Palmeiras']);
    assert.equal(followsMatch(teamFollower, '999', fakeMatch()), true);
    assert.equal(followsMatch(teamFollower, '999', { ...fakeMatch(), homeTeam: { name: 'Santos' }, awayTeam: { name: 'Bahia' } } as Match), false);
  });

  it('sem matchId o filtro não restringe', () => {
    assert.equal(followsMatch(sub('e1', null, {}, ['123'], []), undefined), true);
  });
});

describe('fanout — caminho de envio com fixture', () => {
  it('envia a todos os elegíveis e conta os enviados', async () => {
    const store = new MemoryStore([sub('https://push/a', null), sub('https://push/b', 'user-1')]);
    __setPushStore(store);
    const { calls, sender } = mockSender();
    __setPushSender(sender);
    const sent = await fanout(goalNotification('123'), fakeMatch());
    assert.equal(sent, 2);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].payload.title, '⚽ GOOOL DO PALMEIRAS!');
    assert.equal(calls[0].payload.matchId, '123');
    assert.equal(calls[0].payload.url, '/ao-vivo');
  });

  it('respeita prefs e seguidos', async () => {
    const store = new MemoryStore([
      sub('https://push/a', null, { goals: false }),
      sub('https://push/b', null, {}, ['999']),
      sub('https://push/c', null),
    ]);
    __setPushStore(store);
    const { calls, sender } = mockSender();
    __setPushSender(sender);
    const sent = await fanout(goalNotification('123'), fakeMatch());
    assert.equal(sent, 1);
    assert.equal(calls[0].endpoint, 'https://push/c');
  });

  it('subscription 410 é removida e não conta como enviada; 500 só loga', async () => {
    const store = new MemoryStore([
      sub('https://push/gone', null),
      sub('https://push/err', null),
      sub('https://push/ok', null),
    ]);
    __setPushStore(store);
    const { calls, sender } = mockSender({ 'https://push/gone': 410, 'https://push/err': 500 });
    __setPushSender(sender);
    const sent = await fanout(goalNotification('123'), fakeMatch());
    assert.equal(sent, 1);
    assert.deepEqual(store.removed, ['https://push/gone']);
    assert.equal(calls[0].endpoint, 'https://push/ok');
  });

  it('com userId, só as inscrições daquele usuário recebem', async () => {
    const store = new MemoryStore([
      sub('https://push/a', 'user-1'),
      sub('https://push/b', 'user-2'),
      sub('https://push/c', null),
    ]);
    __setPushStore(store);
    const { calls, sender } = mockSender();
    __setPushSender(sender);
    const sent = await fanout(goalNotification('123'), fakeMatch(), { userId: 'user-1' });
    assert.equal(sent, 1);
    assert.equal(calls[0].endpoint, 'https://push/a');
  });

  it('sem VAPID configurado não envia nada', async () => {
    const pub = process.env.VAPID_PUBLIC_KEY;
    const priv = process.env.VAPID_PRIVATE_KEY;
    delete process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
    const store = new MemoryStore([sub('https://push/a', null)]);
    __setPushStore(store);
    const { calls, sender } = mockSender();
    __setPushSender(sender);
    try {
      assert.equal(await fanout(goalNotification('123'), fakeMatch()), 0);
      assert.equal(calls.length, 0);
    } finally {
      process.env.VAPID_PUBLIC_KEY = pub;
      process.env.VAPID_PRIVATE_KEY = priv;
    }
  });
});

describe('sendTestPush — notificação de teste', () => {
  it('ignora prefs e mira só o usuário', async () => {
    const store = new MemoryStore([
      sub('https://push/a', 'user-1', { matchStartEnd: false }),
      sub('https://push/b', 'user-2'),
    ]);
    __setPushStore(store);
    const { calls, sender } = mockSender();
    __setPushSender(sender);
    const sent = await sendTestPush('user-1');
    assert.equal(sent, 1);
    assert.equal(calls[0].endpoint, 'https://push/a');
    assert.equal(calls[0].payload.title, '🔔 Notificação de teste');
  });

  it('admin (null) envia a todas as inscrições', async () => {
    const store = new MemoryStore([
      sub('https://push/a', 'user-1'),
      sub('https://push/b', null),
    ]);
    __setPushStore(store);
    const { calls, sender } = mockSender();
    __setPushSender(sender);
    assert.equal(await sendTestPush(null), 2);
    assert.equal(calls.length, 2);
  });
});

describe('getUserIdFromToken — validação no servidor', () => {
  const savedUrl = process.env.SUPABASE_URL;
  const savedKey = process.env.SUPABASE_ANON_KEY;

  function stubAuth(check: (token: string) => number): void {
    process.env.SUPABASE_URL = 'https://teste.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'anon-test';
    globalThis.fetch = (async (input: unknown, init?: { headers?: Record<string, string> }) => {
      assert.ok(String(input).startsWith('https://teste.supabase.co/auth/v1/user'));
      const token = (init?.headers?.authorization ?? '').replace(/^Bearer\s+/i, '');
      const status = check(token);
      return new Response(
        status === 200 ? JSON.stringify({ id: 'user-1' }) : JSON.stringify({ error: 'invalid' }),
        { status, headers: { 'content-type': 'application/json' } },
      );
    }) as typeof fetch;
  }

  afterEach(() => {
    if (savedUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = savedUrl;
    if (savedKey === undefined) delete process.env.SUPABASE_ANON_KEY;
    else process.env.SUPABASE_ANON_KEY = savedKey;
  });

  it('token válido devolve o user id', async () => {
    stubAuth((t) => (t === 'token-valido' ? 200 : 401));
    assert.equal(await getUserIdFromToken('token-valido'), 'user-1');
  });

  it('token inválido devolve null', async () => {
    stubAuth(() => 401);
    assert.equal(await getUserIdFromToken('token-ruim'), null);
  });

  it('falha de rede devolve null (não estoura)', async () => {
    process.env.SUPABASE_URL = 'https://teste.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'anon-test';
    globalThis.fetch = (async () => {
      throw new Error('rede fora');
    }) as typeof fetch;
    assert.equal(await getUserIdFromToken('qualquer'), null);
  });

  it('sem envs do servidor devolve null', async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_ANON_KEY;
    assert.equal(await getUserIdFromToken('qualquer'), null);
  });
});

describe('PWA instalável — manifest + service worker', () => {
  const ROOT = join(import.meta.dirname, '..');
  const manifest = JSON.parse(readFileSync(join(ROOT, 'public', 'manifest.webmanifest'), 'utf8')) as {
    background_color?: string;
    theme_color?: string;
    name?: string;
    short_name?: string;
    start_url?: string;
    display?: string;
    scope?: string;
    icons?: Array<{ src?: string; sizes?: string; purpose?: string; type?: string }>;
  };

  it('cores navy, nome, start_url, display e scope', () => {
    assert.equal(manifest.background_color, '#0A1E33');
    assert.equal(manifest.theme_color, '#0A1E33');
    assert.equal(manifest.name, 'New Sports');
    assert.equal(manifest.short_name, 'New Sports');
    assert.equal(manifest.start_url, '/');
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.scope, '/');
  });

  it('ícones 192 e 512 em any + maskable, arquivos PNG válidos', () => {
    const icons = manifest.icons ?? [];
    for (const [sizes, purpose] of [
      ['192x192', 'any'],
      ['512x512', 'any'],
      ['192x192', 'maskable'],
      ['512x512', 'maskable'],
    ] as const) {
      const icon = icons.find((i) => i.sizes === sizes && i.purpose === purpose);
      assert.ok(icon, `falta ícone ${sizes} ${purpose}`);
      assert.equal(icon.type, 'image/png');
      const buf = readFileSync(join(ROOT, 'public', icon.src!.replace(/^\//, '')));
      // Magic bytes PNG.
      assert.deepEqual([...buf.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      // Largura/altura no header IHDR (bytes 16-23, big-endian).
      const w = buf.readUInt32BE(16);
      const h = buf.readUInt32BE(20);
      assert.equal(`${w}x${h}`, sizes);
    }
  });

  it('sw.js v4: push mostra notificação, fetch existe, cache novo', () => {
    const sw = readFileSync(join(ROOT, 'public', 'sw.js'), 'utf8');
    assert.ok(sw.includes("CACHE_NAME = 'new-sports-v4'"), 'SW não está na v4');
    assert.ok(!sw.includes('new-sports-v3'), 'SW ainda cita o cache v3');
    assert.ok(sw.includes("addEventListener('push'"), 'SW sem handler de push');
    assert.ok(sw.includes('showNotification'), 'push não mostra notificação');
    assert.ok(sw.includes("addEventListener('notificationclick'"), 'SW sem handler de clique');
    assert.ok(sw.includes("addEventListener('fetch'"), 'SW sem handler de fetch (critério de instalação)');
    assert.ok(sw.includes('skipWaiting()'), 'SW sem skipWaiting');
    assert.ok(sw.includes('clients.claim()'), 'SW sem clients.claim');
    assert.ok(sw.includes('/icon-192.png'), 'ícones novos fora do app shell do SW');
  });
});

describe('POST /api/push/test e /api/push/subscribe — HTTP', () => {
  const ADMIN_TOKEN = 'test-admin-token-0123456789abcdef';
  let base = '';
  let server: ReturnType<typeof app.listen>;
  const savedAdmin = process.env.ADMIN_TOKEN;
  const savedUrl = process.env.SUPABASE_URL;
  const savedKey = process.env.SUPABASE_ANON_KEY;

  before(async () => {
    process.env.ADMIN_TOKEN = ADMIN_TOKEN;
    process.env.SUPABASE_URL = 'https://teste.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'anon-test';
    server = app.listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (savedAdmin === undefined) delete process.env.ADMIN_TOKEN;
    else process.env.ADMIN_TOKEN = savedAdmin;
    if (savedUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = savedUrl;
    if (savedKey === undefined) delete process.env.SUPABASE_ANON_KEY;
    else process.env.SUPABASE_ANON_KEY = savedKey;
  });

  function stubAuthAndDelegate(): void {
    globalThis.fetch = (async (input: unknown, init?: unknown) => {
      const url = String(input);
      if (url.includes('/auth/v1/user')) {
        const headers = (init as { headers?: Record<string, string> } | undefined)?.headers ?? {};
        const token = (headers.authorization ?? '').replace(/^Bearer\s+/i, '');
        if (token === 'token-user-1') {
          return new Response(JSON.stringify({ id: 'user-1' }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ error: 'invalid' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }
      return originalFetch(input as never, init as never);
    }) as typeof fetch;
  }

  const validSubBody = {
    subscription: {
      endpoint: 'https://push/nova',
      keys: { p256dh: 'chave-p256dh', auth: 'chave-auth' },
    },
    prefs: { goals: true },
  };

  it('sem Authorization devolve 401', async () => {
    stubAuthAndDelegate();
    const store = new MemoryStore([sub('https://push/a', 'user-1')]);
    __setPushStore(store);
    const { sender } = mockSender();
    __setPushSender(sender);
    const res = await fetch(`${base}/api/push/test`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    assert.equal(res.status, 401);
    assert.equal(typeof (await res.json() as { error?: unknown }).error, 'string');
  });

  it('token inválido devolve 401 e não envia', async () => {
    stubAuthAndDelegate();
    const store = new MemoryStore([sub('https://push/a', 'user-1')]);
    __setPushStore(store);
    const { calls, sender } = mockSender();
    __setPushSender(sender);
    const res = await fetch(`${base}/api/push/test`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer token-ruim' },
      body: '{}',
    });
    assert.equal(res.status, 401);
    assert.equal(calls.length, 0);
  });

  it('usuário logado recebe { sent } só com as inscrições dele', async () => {
    stubAuthAndDelegate();
    const store = new MemoryStore([
      sub('https://push/a', 'user-1'),
      sub('https://push/b', 'user-2'),
      sub('https://push/c', null),
    ]);
    __setPushStore(store);
    const { calls, sender } = mockSender();
    __setPushSender(sender);
    const res = await fetch(`${base}/api/push/test`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer token-user-1' },
      body: '{}',
    });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { sent: 1 });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].endpoint, 'https://push/a');
  });

  it('admin envia a todas as inscrições', async () => {
    stubAuthAndDelegate();
    const store = new MemoryStore([
      sub('https://push/a', 'user-1'),
      sub('https://push/b', 'user-2'),
    ]);
    __setPushStore(store);
    const { calls, sender } = mockSender();
    __setPushSender(sender);
    const res = await fetch(`${base}/api/push/test`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${ADMIN_TOKEN}` },
      body: '{}',
    });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { sent: 2 });
    assert.equal(calls.length, 2);
  });

  it('subscribe com token válido grava o user_id; sem token grava null', async () => {
    stubAuthAndDelegate();
    const store = new MemoryStore([]);
    __setPushStore(store);
    const authed = await fetch(`${base}/api/push/subscribe`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer token-user-1' },
      body: JSON.stringify(validSubBody),
    });
    assert.equal(authed.status, 200);
    assert.equal(store.rows.length, 1);
    assert.equal(store.rows[0].user_id, 'user-1');

    const anonBody = {
      ...validSubBody,
      subscription: { ...validSubBody.subscription, endpoint: 'https://push/anonima' },
    };
    const anon = await fetch(`${base}/api/push/subscribe`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(anonBody),
    });
    assert.equal(anon.status, 200);
    assert.equal(store.rows.length, 2);
    assert.equal(store.rows[1].user_id, null);
  });

  it('subscribe com token inválido devolve 401 e não grava', async () => {
    stubAuthAndDelegate();
    const store = new MemoryStore([]);
    __setPushStore(store);
    const res = await fetch(`${base}/api/push/subscribe`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer token-ruim' },
      body: JSON.stringify(validSubBody),
    });
    assert.equal(res.status, 401);
    assert.equal(store.rows.length, 0);
  });
});
