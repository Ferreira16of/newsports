// New Sports — testes do item 1 (rodada 2): agrupamento por liga de
// verdade no caminho do scoreboard ESPN.
//
// Evidência (medida 2026-12-08 no payload real, fixture
// server/fixtures/espn-scoreboard-20261208.json — 5 eventos, 3 ligas):
// o scoreboard `all` NÃO traz nome de liga por evento: `leagues` no topo
// é `[{ calendar: [] }]`, `competitions[0].league` não existe; só o `uid`
// traz o id (`l:775`) e, em 11/13 ligas do dia, os links trazem o slug
// (`.../league/uefa.champions`). O nome real resolve pela core API ESPN
// por slug ou pelo summary (`header.league.name`). Sem o resolvedor,
// "Todos" mostrava um único grupo "FUTEBOL 10/57" misturando ligas.
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  clearProviderCache,
  fromEspn,
  leagueSlugFromLinks,
  resolveLeagueNames,
  sportsProvider,
} from './provider.js';
import { groupByTournament } from '../src/lib/match.js';
import type { Match } from '../src/types.js';

const FIXTURE = JSON.parse(
  readFileSync(join(import.meta.dirname, 'fixtures', 'espn-scoreboard-20261208.json'), 'utf8'),
) as { events: Record<string, unknown>[] };

describe('leagueSlugFromLinks — slug da liga nos links do evento', () => {
  it('extrai o slug do link team-stats (.../league/uefa.champions)', () => {
    const event = FIXTURE.events.find((e) => String(e.uid).includes('l:775~'));
    assert.ok(event);
    assert.equal(leagueSlugFromLinks(event.links), 'uefa.champions');
  });
  it('sem link com /league/, devolve undefined (caso das ligas 650/670)', () => {
    const event = FIXTURE.events.find((e) => String(e.uid).includes('l:650~'));
    assert.ok(event);
    assert.equal(leagueSlugFromLinks(event.links), undefined);
    assert.equal(leagueSlugFromLinks([]), undefined);
    assert.equal(leagueSlugFromLinks(undefined), undefined);
  });
});

describe('fromEspn — id da liga no uid + slug nos links (fixture real)', () => {
  it('liga 775: id do uid e slug uefa.champions; nome segue o fallback até o resolvedor', () => {
    const m = fromEspn(FIXTURE.events.find((e) => String(e.uid).includes('l:775~')) as Record<string, unknown>);
    assert.equal(m.tournament.id, '775');
    assert.equal(m.tournament.slug, 'uefa.champions');
    assert.equal(m.tournament.name, 'Futebol');
  });
  it('liga 650: id do uid, sem slug — o resolvedor usa o summary', () => {
    const m = fromEspn(FIXTURE.events.find((e) => String(e.uid).includes('l:650~')) as Record<string, unknown>);
    assert.equal(m.tournament.id, '650');
    assert.equal(m.tournament.slug, undefined);
  });
});

describe('resolveLeagueNames — nome real por liga (core API por slug, summary sem slug)', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearProviderCache();
  });

  // Mock por URL: core API devolve nome por slug; summary devolve
  // header.league.name; qualquer outra URL estoura (o teste não pode
  // passar por acidente com um fetch não roteado).
  function mockLeagueFetch(counter?: { core: number; summary: number }): void {
    globalThis.fetch = (async (url: string) => {
      const u = String(url);
      if (u.includes('sports.core.api.espn.com')) {
        if (counter) counter.core += 1;
        const slug = u.split('/leagues/')[1]?.split('?')[0];
        const names: Record<string, { id: string; name: string }> = {
          'uefa.champions': { id: '775', name: 'UEFA Champions League' },
          'eng.2': { id: '3914', name: 'English League Championship' },
        };
        const body = names[slug ?? ''];
        if (!body) throw new Error(`slug desconhecido no mock: ${slug}`);
        return { ok: true, text: async () => JSON.stringify(body) };
      }
      if (u.includes('/summary?')) {
        if (counter) counter.summary += 1;
        return {
          ok: true,
          text: async () =>
            JSON.stringify({ header: { league: { id: '650', name: 'Colombian Primera A' } } }),
        };
      }
      throw new Error(`fetch inesperado em ${u}`);
    }) as unknown as typeof fetch;
  }

  const fixtureMatches = (): Match[] => FIXTURE.events.map((e) => fromEspn(e));

  it('resolve os nomes das 3 ligas do fixture (775 e 3914 pela core API, 650 pelo summary)', async () => {
    clearProviderCache();
    mockLeagueFetch();
    const matches = fixtureMatches();
    await resolveLeagueNames(matches);
    const names = [...new Set(matches.map((m) => m.tournament.name))].sort();
    assert.deepEqual(names, ['Colombian Primera A', 'English League Championship', 'UEFA Champions League']);
    assert.ok(!names.includes('Futebol'));
    const groups = groupByTournament(matches);
    assert.equal(groups.length, 3);
    assert.equal(groups.find((g) => g.name === 'UEFA Champions League')?.matches.length, 2);
    assert.equal(groups.find((g) => g.name === 'Colombian Primera A')?.matches.length, 2);
    assert.equal(groups.find((g) => g.name === 'English League Championship')?.matches.length, 1);
  });

  it('segunda chamada usa o cache de 24 h: não refaz os fetches de nome', async () => {
    clearProviderCache();
    const counter = { core: 0, summary: 0 };
    mockLeagueFetch(counter);
    const matches = fixtureMatches();
    await resolveLeagueNames(matches);
    assert.equal(counter.core, 2);
    assert.equal(counter.summary, 1);
    // Os nomes já estão preenchidos nos objetos, mas uma lista nova com
    // os mesmos ids (fallback 'Futebol') resolve só do cache.
    const fresh = fixtureMatches();
    await resolveLeagueNames(fresh);
    assert.equal(counter.core, 2);
    assert.equal(counter.summary, 1);
    assert.equal(fresh[0].tournament.name, 'UEFA Champions League');
  });

  it('falha total de rede: o grupo continua separado por liga, com o id honesto ("Liga <id>")', async () => {
    clearProviderCache();
    globalThis.fetch = (async () => {
      throw new Error('rede fora');
    }) as unknown as typeof fetch;
    const matches = fixtureMatches();
    await resolveLeagueNames(matches);
    const names = [...new Set(matches.map((m) => m.tournament.name))].sort();
    assert.deepEqual(names, ['Liga 3914', 'Liga 650', 'Liga 775']);
    assert.equal(groupByTournament(matches).length, 3);
  });

  it('não toca em nome real já presente nem em id Sofascore (outro namespace)', async () => {
    clearProviderCache();
    mockLeagueFetch();
    const real: Match = {
      ...fixtureMatches()[0],
      tournament: { id: '775', name: 'UEFA Champions League', slug: 'uefa.champions' },
    };
    const sofa: Match = {
      ...fixtureMatches()[0],
      id: '16939023',
      externalId: '16939023',
      tournament: { id: '138314', name: 'Futebol' },
    };
    await resolveLeagueNames([real, sofa]);
    assert.equal(real.tournament.name, 'UEFA Champions League');
    assert.equal(sofa.tournament.name, 'Futebol');
  });
});

describe('calendar() end-to-end — 2026-12-08 com nomes de liga reais', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearProviderCache();
  });

  it('o calendário devolve as 3 ligas do fixture com nomes reais (nunca um único "FUTEBOL")', async () => {
    clearProviderCache();
    globalThis.fetch = (async (url: string) => {
      const u = String(url);
      if (u.includes('sports.core.api.espn.com')) {
        const slug = u.split('/leagues/')[1]?.split('?')[0];
        const names: Record<string, { id: string; name: string }> = {
          'uefa.champions': { id: '775', name: 'UEFA Champions League' },
          'eng.2': { id: '3914', name: 'English League Championship' },
        };
        return { ok: true, text: async () => JSON.stringify(names[slug ?? ''] ?? {}) };
      }
      if (u.includes('/summary?')) {
        return {
          ok: true,
          text: async () =>
            JSON.stringify({ header: { league: { id: '650', name: 'Colombian Primera A' } } }),
        };
      }
      if (u.includes('scoreboard')) {
        return { ok: true, text: async () => JSON.stringify({ events: FIXTURE.events }) };
      }
      throw new Error(`fetch inesperado em ${u}`);
    }) as unknown as typeof fetch;
    const list = await sportsProvider.calendar('2026-12-08');
    assert.equal(list.length, 5);
    const groups = groupByTournament(list);
    assert.equal(groups.length, 3);
    assert.ok(!groups.some((g) => g.name === 'Futebol'));
    assert.deepEqual(
      groups.map((g) => g.name).sort(),
      ['Colombian Primera A', 'English League Championship', 'UEFA Champions League'],
    );
  });
});
