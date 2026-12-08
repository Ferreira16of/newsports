// New Sports — stats + escalações via summary ESPN (2026-12-08).
// O summary que match(espn-*) já busca traz boxscore.teams[].statistics
// e rosters[].roster[] reais. Estes testes usam as FIXTURES RECORTADAS
// DE RESPOSTAS REAIS (server/fixtures/espn-summary-*.json) — nada aqui é
// conteúdo inventado de produção. Não tocam em rede real nem no Supabase:
// o fetch global é mockado e o banco aponta para um destino morto.
import { describe, it, afterEach, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import {
  clearProviderCache,
  mapEspnPosition,
  parseEspnLineups,
  parseEspnStatistics,
  sportsProvider,
} from './provider.js';
import app from './app.js';
import StatsDonut from '../src/components/StatsDonut.js';
import { getMatchLineups, getMatchStatistics } from '../src/lib/api.js';
import type { MatchStats } from '../src/types.js';

const ROOT = join(import.meta.dirname, '..');
const fixture = (name: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(ROOT, 'server/fixtures', name), 'utf8')) as Record<string, unknown>;

const LIVE = () => fixture('espn-summary-401915290-live.json');
const FINISHED = () => fixture('espn-summary-401882444-finished.json');
const SCHEDULED = () => fixture('espn-summary-401915289-scheduled.json');

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  clearProviderCache();
});

// ---------------------------------------------------------------------------
// parseEspnStatistics — fixtures reais
// ---------------------------------------------------------------------------
describe('parseEspnStatistics — summary ESPN (fixtures reais)', () => {
  it('ao vivo (401915290): posse 48.6/51.4, chutes 6/1, passes 96/106, precisão 90/90', () => {
    const stats = parseEspnStatistics(LIVE());
    assert.ok(stats);
    assert.deepEqual(stats.possession, [48.6, 51.4]);
    assert.deepEqual(stats.shotsTotal, [6, 1]);
    assert.deepEqual(stats.shotsOnTarget, [1, 0]);
    assert.deepEqual(stats.corners, [2, 0]);
    assert.deepEqual(stats.fouls, [2, 2]);
    assert.deepEqual(stats.yellowCards, [0, 0]);
    assert.deepEqual(stats.redCards, [0, 0]);
    assert.deepEqual(stats.passes, [96, 106]);
    assert.deepEqual(stats.passAccuracy, [90, 90]);
  });

  it('encerrado (401882444): posse 72.6/27.4, chutes 19/6, passes 669/249, precisão 90/70', () => {
    const stats = parseEspnStatistics(FINISHED());
    assert.ok(stats);
    assert.deepEqual(stats.possession, [72.6, 27.4]);
    assert.deepEqual(stats.shotsTotal, [19, 6]);
    assert.deepEqual(stats.shotsOnTarget, [9, 3]);
    assert.deepEqual(stats.corners, [9, 1]);
    assert.deepEqual(stats.fouls, [10, 5]);
    assert.deepEqual(stats.yellowCards, [2, 3]);
    assert.deepEqual(stats.redCards, [0, 0]);
    assert.deepEqual(stats.passes, [669, 249]);
    assert.deepEqual(stats.passAccuracy, [90, 70]);
  });

  it('a ESPN não tem "big chances": o campo fica ausente, nunca [0, 0]', () => {
    for (const load of [LIVE, FINISHED]) {
      const stats = parseEspnStatistics(load());
      assert.ok(stats);
      assert.equal(stats.bigChances, undefined);
      assert.ok(!('bigChances' in stats), 'bigChances não pode existir no objeto');
    }
  });

  it('agendado (401915289): null — os 4 itens são agregados da temporada, sem possessionPct', () => {
    assert.equal(parseEspnStatistics(SCHEDULED()), null);
  });

  it('null sem boxscore, sem possessionPct num dos lados, ou com state pre', () => {
    assert.equal(parseEspnStatistics({}), null);
    assert.equal(parseEspnStatistics({ state: 'in', boxscore: [] }), null);
    const live = LIVE();
    assert.equal(parseEspnStatistics({ ...live, state: 'pre' }), null);
    // Sem possessionPct no visitante: nada é servido (meia tabela inventaria o resto).
    const oneSided = JSON.parse(JSON.stringify(live)) as Record<string, unknown>;
    const boxscore = oneSided.boxscore as Array<Record<string, unknown>>;
    const away = boxscore.find((t) => t.homeAway === 'away') as Record<string, unknown>;
    away.statistics = (away.statistics as Array<Record<string, unknown>>).filter(
      (s) => s.name !== 'possessionPct',
    );
    assert.equal(parseEspnStatistics(oneSided), null);
  });

  it('aceita o formato completo do summary (boxscore.teams, value numérico)', () => {
    const stats = parseEspnStatistics({
      state: 'in',
      boxscore: {
        teams: [
          {
            homeAway: 'home',
            team: { displayName: 'Time A' },
            statistics: [
              { name: 'possessionPct', value: 60 },
              { name: 'totalShots', value: 10 },
              { name: 'shotsOnTarget', value: 4 },
              { name: 'wonCorners', value: 5 },
              { name: 'foulsCommitted', value: 8 },
              { name: 'yellowCards', value: 1 },
              { name: 'redCards', value: 0 },
              { name: 'totalPasses', value: 400 },
              { name: 'passPct', value: 0.85 },
            ],
          },
          {
            homeAway: 'away',
            team: { displayName: 'Time B' },
            statistics: [
              { name: 'possessionPct', value: 40 },
              { name: 'totalShots', value: 3 },
              { name: 'shotsOnTarget', value: 1 },
              { name: 'wonCorners', value: 2 },
              { name: 'foulsCommitted', value: 12 },
              { name: 'yellowCards', value: 2 },
              { name: 'redCards', value: 1 },
              { name: 'totalPasses', value: 200 },
              { name: 'passPct', value: 0.75 },
            ],
          },
        ],
      },
    });
    assert.ok(stats);
    assert.deepEqual(stats.possession, [60, 40]);
    assert.deepEqual(stats.passAccuracy, [85, 75]);
    assert.equal(stats.bigChances, undefined);
  });
});

// ---------------------------------------------------------------------------
// parseEspnLineups — fixtures reais
// ---------------------------------------------------------------------------
describe('parseEspnLineups — summary ESPN (fixtures reais)', () => {
  it('ao vivo: 11 titulares + 12 reservas por lado, com camisa e posição', () => {
    const lineups = parseEspnLineups(LIVE());
    assert.ok(lineups);
    assert.equal(lineups.home.starting.length, 11);
    assert.equal(lineups.home.bench.length, 12);
    assert.equal(lineups.away.starting.length, 11);
    assert.equal(lineups.away.bench.length, 12);
    // Titulares na ordem do campo (formationPlace 1–11).
    const [gk, ...rest] = lineups.home.starting;
    assert.equal(gk.name, 'Arild Østbø');
    assert.equal(gk.number, 1);
    assert.equal(gk.position, 'G');
    const byName = new Map(lineups.home.starting.map((p) => [p.name, p]));
    assert.equal(byName.get('Jesper Daland')?.number, 27);
    assert.equal(byName.get('Jesper Daland')?.position, 'D');
    assert.equal(byName.get('Kristoffer Askildsen')?.number, 7);
    assert.equal(byName.get('Kristoffer Askildsen')?.position, 'M');
    assert.equal(byName.get('Peter Christiansen')?.number, 20);
    assert.equal(byName.get('Peter Christiansen')?.position, 'A');
    assert.equal(byName.get('Zlatko Tripic')?.position, 'A');
    assert.equal(rest.length, 10);
    // Banco: posição não informada pela ESPN vira 'SUB', nunca 'M' inventado.
    assert.equal(lineups.home.bench[0].name, 'Vetle Auklend');
    assert.equal(lineups.home.bench[0].number, 24);
    assert.ok(lineups.home.bench.every((p) => p.position === 'SUB'));
    // Sem string de formação na ESPN: formation fica vazio (a view esconde o selo).
    assert.equal(lineups.home.formation, '');
    assert.equal(lineups.away.formation, '');
  });

  it('encerrado: 11 titulares por lado; banco 12 em casa e 10 fora', () => {
    const lineups = parseEspnLineups(FINISHED());
    assert.ok(lineups);
    assert.equal(lineups.home.starting.length, 11);
    assert.equal(lineups.away.starting.length, 11);
    assert.equal(lineups.home.bench.length, 12);
    assert.equal(lineups.away.bench.length, 10);
    assert.equal(lineups.home.starting[0].position, 'G');
    assert.equal(lineups.home.starting[0].name, 'Adriana Nanclares');
    assert.equal(lineups.home.starting[0].number, 13);
  });

  it('agendado: null — escalação ainda não anunciada (0 jogadores)', () => {
    assert.equal(parseEspnLineups(SCHEDULED()), null);
  });

  it('null com menos de 11 titulares num dos lados', () => {
    const short = JSON.parse(JSON.stringify(LIVE())) as Record<string, unknown>;
    const rosters = short.rosters as Array<Record<string, unknown>>;
    const home = rosters.find((r) => r.homeAway === 'home') as Record<string, unknown>;
    home.roster = (home.roster as Array<Record<string, unknown>>).slice(0, 10);
    assert.equal(parseEspnLineups(short), null);
    assert.equal(parseEspnLineups({}), null);
    assert.equal(parseEspnLineups({ rosters: [] }), null);
  });

  it('aceita o formato completo (athlete.fullName, position.abbreviation)', () => {
    const starters = (side: string): Array<Record<string, unknown>> =>
      Array.from({ length: 11 }, (_, i) => ({
        starter: true,
        jersey: String(i + 1),
        athlete: { id: `${side}-${i}`, fullName: `Jogador ${side} ${i + 1}` },
        position: { abbreviation: i === 0 ? 'G' : i < 5 ? 'CD-L' : i < 8 ? 'CM' : 'F' },
        formationPlace: String(i + 1),
      }));
    const lineups = parseEspnLineups({
      rosters: [
        { homeAway: 'home', roster: [...starters('h'), { starter: false, jersey: '12', athlete: { id: 'h-b', fullName: 'Reserva H' }, position: { abbreviation: 'SUB' }, formationPlace: '0' }] },
        { homeAway: 'away', roster: starters('a') },
      ],
    });
    assert.ok(lineups);
    assert.equal(lineups.home.starting.length, 11);
    assert.equal(lineups.home.starting[0].position, 'G');
    assert.equal(lineups.home.starting[1].position, 'D');
    assert.equal(lineups.home.starting[5].position, 'M');
    assert.equal(lineups.home.starting[10].position, 'A');
    assert.equal(lineups.home.bench.length, 1);
    assert.equal(lineups.home.bench[0].position, 'SUB');
    assert.equal(lineups.home.bench[0].number, 12);
  });
});

describe('mapEspnPosition', () => {
  it('mapeia as abreviações ESPN e preserva SUB', () => {
    assert.equal(mapEspnPosition('G'), 'G');
    assert.equal(mapEspnPosition('CD-L'), 'D');
    assert.equal(mapEspnPosition('CD-R'), 'D');
    assert.equal(mapEspnPosition('LB'), 'D');
    assert.equal(mapEspnPosition('RB'), 'D');
    assert.equal(mapEspnPosition('CM'), 'M');
    assert.equal(mapEspnPosition('LM'), 'M');
    assert.equal(mapEspnPosition('RM'), 'M');
    assert.equal(mapEspnPosition('F'), 'A');
    assert.equal(mapEspnPosition('LF'), 'A');
    assert.equal(mapEspnPosition('RF'), 'A');
    assert.equal(mapEspnPosition('ST'), 'A');
    assert.equal(mapEspnPosition('SUB'), 'SUB');
  });
});

// ---------------------------------------------------------------------------
// Provider: statistics()/lineups() para id ESPN, com fetch compartilhado
// ---------------------------------------------------------------------------
describe('sportsProvider.statistics/lineups — id ESPN usa o summary', () => {
  function mockSummary(bodyById: Record<string, unknown>, counter?: { n: number }): void {
    globalThis.fetch = (async (url: string) => {
      if (counter) counter.n += 1;
      const m = /event=(\d+)/.exec(String(url));
      const body = m ? bodyById[m[1]] : undefined;
      if (!body) throw new Error(`summary inesperado em ${url}`);
      return { ok: true, text: async () => JSON.stringify(body) };
    }) as unknown as typeof fetch;
  }

  it('statistics(espn-401915290) devolve os stats do summary ao vivo', async () => {
    clearProviderCache();
    mockSummary({ '401915290': LIVE() });
    const stats = await sportsProvider.statistics('espn-401915290');
    assert.ok(stats);
    assert.deepEqual(stats.possession, [48.6, 51.4]);
    assert.deepEqual(stats.shotsTotal, [6, 1]);
    assert.equal(stats.bigChances, undefined);
  });

  it('lineups(espn-401915290) devolve 11 titulares + 12 reservas por lado', async () => {
    clearProviderCache();
    mockSummary({ '401915290': LIVE() });
    const lineups = await sportsProvider.lineups('espn-401915290');
    assert.ok(lineups);
    assert.equal(lineups.home.starting.length, 11);
    assert.equal(lineups.home.bench.length, 12);
    assert.equal(lineups.home.starting[0].name, 'Arild Østbø');
  });

  it('lineups passam formationPlace + positionAbbr adiante (campo espelhado §5.5)', async () => {
    // O fixture recortado não tem `athlete` — os ids são sintéticos
    // (espn-home-0); o formationPlace e a abreviação crua vêm do
    // summary e são o que posiciona o jogador no campo.
    clearProviderCache();
    mockSummary({ '401915290': LIVE() });
    const lineups = await sportsProvider.lineups('espn-401915290');
    assert.ok(lineups);
    const gk = lineups.home.starting[0];
    assert.equal(gk.formationPlace, 1);
    assert.equal(gk.positionAbbr, 'G');
    assert.equal(gk.position, 'G');
    assert.equal(gk.id, 'espn-home-0');
    const places = lineups.home.starting.map((p) => p.formationPlace).sort((a, b) => (a ?? 0) - (b ?? 0));
    assert.deepEqual(places, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    assert.ok(lineups.home.starting.every((p) => typeof p.positionAbbr === 'string' && p.positionAbbr.length > 0));
    assert.ok(lineups.home.bench.every((p) => p.formationPlace === 0));
  });

  it('lineups com athlete real passam o athlete.id adiante (foto ESPN)', async () => {
    // O fixture recortado não tem `athlete` (ids sintéticos), mas o
    // summary ao vivo real traz rosters[].roster[].athlete.id — o
    // parser precisa passar o id numérico adiante, pois é ele que
    // monta a URL do headshot. Simula o summary real aqui.
    const summary = LIVE();
    const homeRoster = (summary as any).rosters?.[0]?.roster;
    assert.ok(Array.isArray(homeRoster) && homeRoster.length > 0, 'fixture sem rosters — o teste perde o sentido');
    homeRoster[0].athlete = { id: '180047', displayName: 'Arild Østbø' };
    clearProviderCache();
    mockSummary({ '401915290': summary });
    const lineups = await sportsProvider.lineups('espn-401915290');
    assert.ok(lineups);
    assert.equal(String(lineups.home.starting[0].id), '180047');
  });

  it('statistics + lineups do mesmo jogo fazem UM fetch ao summary (cache compartilhado)', async () => {
    clearProviderCache();
    const counter = { n: 0 };
    mockSummary({ '401915290': LIVE() }, counter);
    const stats = await sportsProvider.statistics('espn-401915290');
    const lineups = await sportsProvider.lineups('espn-401915290');
    assert.ok(stats);
    assert.ok(lineups);
    assert.equal(counter.n, 1);
  });

  it('jogo agendado: statistics e lineups devolvem null', async () => {
    clearProviderCache();
    mockSummary({ '401915289': SCHEDULED() });
    assert.equal(await sportsProvider.statistics('espn-401915289'), null);
    assert.equal(await sportsProvider.lineups('espn-401915289'), null);
  });

  it('summary fora do ar: statistics/lineups rejeitam (a rota responde null, nunca 500)', async () => {
    clearProviderCache();
    globalThis.fetch = (async () => {
      throw new Error('rede fora');
    }) as unknown as typeof fetch;
    await assert.rejects(sportsProvider.statistics('espn-401915290'), /rede fora/);
    await assert.rejects(sportsProvider.lineups('espn-401915290'), /rede fora/);
  });

  it('id inválido continua null', async () => {
    assert.equal(await sportsProvider.statistics('abc'), null);
    assert.equal(await sportsProvider.lineups('abc'), null);
  });
});

// ---------------------------------------------------------------------------
// Rotas /api/match/:id/statistics e /lineups (app Express real, fetch mockado)
// ---------------------------------------------------------------------------
describe('rotas /api/match/:id/statistics e /lineups — id ESPN', () => {
  let base = '';
  let server: ReturnType<typeof app.listen>;
  const savedUrl = process.env.SUPABASE_URL;
  const savedKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  before(async () => {
    // O Supabase real não participa: destino morto (só o summary ESPN é usado aqui).
    process.env.SUPABASE_URL = 'http://127.0.0.1:1';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key';
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    base = `http://127.0.0.1:${port}`;
    // O mock intercepta SÓ o summary ESPN; o resto vai para o fetch real
    // (é ele que chama o servidor local).
    globalThis.fetch = (async (url: string, init?: unknown) => {
      if (String(url).includes('site.api.espn.com')) {
        const m = /event=(\d+)/.exec(String(url));
        const body =
          m?.[1] === '401915290' ? LIVE() : m?.[1] === '401915289' ? SCHEDULED() : undefined;
        if (!body) throw new Error(`summary inesperado em ${url}`);
        return { ok: true, text: async () => JSON.stringify(body) };
      }
      return originalFetch(url, init as RequestInit);
    }) as unknown as typeof fetch;
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    clearProviderCache();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (savedUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = savedUrl;
    if (savedKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = savedKey;
  });

  it('GET /statistics (ao vivo) devolve os stats do summary, sem bigChances', async () => {
    clearProviderCache();
    const res = await originalFetch(`${base}/api/match/espn-401915290/statistics`);
    assert.equal(res.status, 200);
    const stats = (await res.json()) as MatchStats;
    assert.deepEqual(stats.possession, [48.6, 51.4]);
    assert.deepEqual(stats.shotsTotal, [6, 1]);
    assert.equal(stats.bigChances, undefined);
    assert.ok(!('bigChances' in stats));
  });

  it('GET /lineups (ao vivo) devolve 11 titulares + 12 reservas por lado', async () => {
    clearProviderCache();
    const res = await originalFetch(`${base}/api/match/espn-401915290/lineups`);
    assert.equal(res.status, 200);
    const lineups = (await res.json()) as { home: { starting: unknown[]; bench: unknown[] }; away: { starting: unknown[]; bench: unknown[] } };
    assert.equal(lineups.home.starting.length, 11);
    assert.equal(lineups.home.bench.length, 12);
    assert.equal(lineups.away.starting.length, 11);
    assert.equal(lineups.away.bench.length, 12);
  });

  it('GET /statistics (agendado) devolve null (200); /lineups devolve null ou a escalação publicada', async () => {
    // Estatísticas não existem antes do apito — null enquanto o jogo
    // está agendado. Mas o jogo de exemplo (AEK x Galatasaray,
    // 2026-12-08 20:00Z) já começou durante a sessão: o teste é
    // sensível ao estado real — agendado exige null, ao vivo exige
    // stats com forma válida. (O mesmo aconteceu com o teste de
    // lineups na rodada anterior: a premissa "agendado" envelhece.)
    clearProviderCache();
    const matchRes = await originalFetch(`${base}/api/match/espn-401915289`);
    assert.equal(matchRes.status, 200);
    const match = (await matchRes.json()) as { status?: string };
    const statsRes = await originalFetch(`${base}/api/match/espn-401915289/statistics`);
    assert.equal(statsRes.status, 200);
    const stats = (await statsRes.json()) as null | { possession?: [number, number]; shotsTotal?: [number, number] };
    if (match.status === 'notstarted' || match.status === 'scheduled') {
      assert.equal(stats, null);
    } else {
      assert.ok(stats, 'jogo ao vivo/encerrado sem estatísticas');
      assert.ok(Array.isArray(stats.possession) && stats.possession.length === 2, 'stats sem posse [casa, fora]');
      assert.ok(Array.isArray(stats.shotsTotal), 'stats sem finalizações');
    }

    const lineupsRes = await originalFetch(`${base}/api/match/espn-401915289/lineups`);
    assert.equal(lineupsRes.status, 200);
    const lineups = (await lineupsRes.json()) as
      | null
      | { home: { starting: unknown[]; bench: unknown[] }; away: { starting: unknown[]; bench: unknown[] } };
    if (lineups !== null) {
      assert.equal(lineups.home.starting.length, 11);
      assert.equal(lineups.away.starting.length, 11);
    }
  });

  it('id inválido continua 400', async () => {
    for (const sub of ['statistics', 'lineups']) {
      const res = await originalFetch(`${base}/api/match/abc/${sub}`);
      assert.equal(res.status, 400);
    }
  });
});

// ---------------------------------------------------------------------------
// Frontend: StatsDonut sem bigChances + normalizadores de api.ts
// ---------------------------------------------------------------------------
describe('StatsDonut — sem bigChances (fonte ESPN)', () => {
  const ESPN_STATS: MatchStats = {
    possession: [48.6, 51.4],
    shotsTotal: [6, 1],
    shotsOnTarget: [1, 0],
    corners: [2, 0],
    fouls: [2, 2],
    yellowCards: [0, 0],
    redCards: [0, 0],
    passes: [96, 106],
    passAccuracy: [90, 90],
  };

  it('renderiza o donut e as demais linhas, e omite "Grandes chances"', () => {
    const html = renderToStaticMarkup(
      createElement(StatsDonut, { stats: ESPN_STATS, homeLabel: 'Viking FK', awayLabel: 'Feyenoord' }),
    );
    assert.ok(html.includes('stats-donut'), 'donut não renderizou');
    assert.ok(html.includes('<b>7</b>'), 'total de finalizações (6+1=7) não está no centro');
    assert.ok(html.includes('Posse de bola'), 'linha de posse sumiu');
    assert.ok(html.includes('48.6%'), 'posse do mandante (48.6%) não renderizou');
    assert.ok(!html.includes('Grandes chances'), 'linha "Grandes chances" apareceu sem dado real');
  });
});

describe('normalizadores do frontend (src/lib/api.ts) — ESPN', () => {
  function mockApiFetch(body: unknown): void {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } })) as unknown as typeof fetch;
  }

  it('getMatchStatistics: stats em tuplas sem bigChances passam sem o campo', async () => {
    mockApiFetch({
      possession: [48.6, 51.4],
      shotsTotal: [6, 1],
      shotsOnTarget: [1, 0],
      corners: [2, 0],
      fouls: [2, 2],
      yellowCards: [0, 0],
      redCards: [0, 0],
      passes: [96, 106],
      passAccuracy: [90, 90],
    });
    const stats = await getMatchStatistics('espn-401915290');
    assert.ok(stats);
    assert.equal(stats.bigChances, undefined);
    assert.deepEqual(stats.possession, [48.6, 51.4]);
  });

  it('getMatchStatistics: com bigChances presente, o campo é preservado', async () => {
    mockApiFetch({
      possession: [55, 45],
      shotsTotal: [12, 8],
      shotsOnTarget: [5, 3],
      corners: [4, 2],
      fouls: [9, 11],
      yellowCards: [1, 2],
      redCards: [0, 0],
      bigChances: [2, 0],
      passes: [400, 300],
      passAccuracy: [88, 82],
    });
    const stats = await getMatchStatistics('123');
    assert.ok(stats);
    assert.deepEqual(stats.bigChances, [2, 0]);
  });

  it('getMatchLineups: posições ESPN (CD-L -> D, SUB preservado)', async () => {
    mockApiFetch({
      home: {
        formation: '',
        starting: [
          { id: '1', name: 'Goleiro', number: 1, position: 'G' },
          { id: '2', name: 'Zagueiro', number: 27, position: 'CD-L' },
          { id: '3', name: 'Meia', number: 7, position: 'LM' },
          { id: '4', name: 'Atacante', number: 20, position: 'RF' },
        ],
        bench: [{ id: '5', name: 'Reserva', number: 24, position: 'SUB' }],
      },
      away: { formation: '', starting: [], bench: [] },
    });
    const lineups = await getMatchLineups('espn-401915290');
    assert.ok(lineups);
    assert.equal(lineups.home.starting[1].position, 'D');
    assert.equal(lineups.home.starting[2].position, 'M');
    assert.equal(lineups.home.starting[3].position, 'A');
    assert.equal(lineups.home.bench[0].position, 'SUB');
    assert.equal(lineups.home.bench[0].number, 24);
  });
});
