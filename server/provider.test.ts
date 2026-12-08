// New Sports — testes do provider (mapeamento puro, sem rede).
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  clearProviderCache,
  fromEspn,
  fromSofascore,
  parseSofascoreLineups,
  parseSofascoreStatistics,
  sportsProvider,
} from './provider.js';

describe('fromEspn — id prefixado e mapeamento', () => {
  const espnEvent = {
    id: '401915290',
    date: '2026-12-08T17:45:00Z',
    status: {
      type: {
        state: 'in',
        completed: false,
        detail: "16'",
        shortDetail: "16'",
        displayClock: "16'",
      },
    },
    competitions: [
      {
        league: { id: '23', name: 'English Premier League', slug: 'eng.1' },
        competitors: [
          {
            homeAway: 'home',
            score: '1',
            team: { id: '359', displayName: 'Arsenal', abbreviation: 'ARS', logo: 'https://x/logo.png' },
          },
          {
            homeAway: 'away',
            score: '0',
            team: { id: '364', displayName: 'Liverpool', abbreviation: 'LIV' },
          },
        ],
        venue: { fullName: 'Emirates Stadium', address: { city: 'London' } },
        details: [],
      },
    ],
    league: { id: '23', name: 'English Premier League', abbreviation: 'ENG' },
  };

  it('prefixa o id com espn- para não colidir com o Sofascore', () => {
    const m = fromEspn(espnEvent);
    assert.equal(m.id, 'espn-401915290');
    assert.equal(m.externalId, 'espn-401915290');
  });

  it('mapeia placar, status ao vivo e minuto', () => {
    const m = fromEspn(espnEvent);
    assert.equal(m.homeScore.current, 1);
    assert.equal(m.awayScore.current, 0);
    assert.equal(m.status, 'inprogress');
    assert.equal(m.minute, "16'");
    assert.equal(m.homeTeam.name, 'Arsenal');
    assert.equal(m.tournament.name, 'English Premier League');
  });

  it('partida agendada fica notstarted sem placar', () => {
    const m = fromEspn({
      ...espnEvent,
      status: { type: { state: 'pre', completed: false, detail: 'Tue, December 8th', shortDetail: '12/8 - 12:45 PM' } },
      competitions: [
        {
          ...espnEvent.competitions[0],
          competitors: [
            { ...espnEvent.competitions[0].competitors[0], score: null },
            { ...espnEvent.competitions[0].competitors[1], score: null },
          ],
        },
      ],
    });
    assert.equal(m.status, 'notstarted');
    assert.equal(m.homeScore.current, undefined);
  });
});

describe('fromSofascore — mapeamento básico', () => {
  it('id fica nu e status normalizado', () => {
    const m = fromSofascore({
      id: 12555600,
      status: { type: 'inprogress', description: '2nd Half', minute: 67 },
      startTimestamp: 1765200000,
      tournament: { id: 1, name: 'Premier League', category: { name: 'England' } },
      homeTeam: { id: 10, name: 'Arsenal', shortName: 'ARS' },
      awayTeam: { id: 11, name: 'Chelsea', shortName: 'CHE' },
      homeScore: { current: 2 },
      awayScore: { current: 1 },
    });
    assert.equal(m.id, '12555600');
    assert.equal(m.externalId, '12555600');
    assert.equal(m.status, '2nd_half');
    assert.equal(m.minute, "67'");
    assert.equal(m.homeScore.current, 2);
  });
});

describe('parseSofascoreStatistics', () => {
  it('mapeia grupos reais e retorna null sem grupos', () => {
    const parsed = parseSofascoreStatistics({
      statistics: [
        {
          groups: [
            {
              statisticsItems: [
                { name: 'Ball possession', home: '55%', away: '45%' },
                { name: 'Total shots', home: '12', away: '8' },
                { name: 'Yellow cards', home: '2', away: '1' },
              ],
            },
          ],
        },
      ],
    });
    assert.ok(parsed);
    assert.deepEqual(parsed.possession, [55, 45]);
    assert.deepEqual(parsed.shotsTotal, [12, 8]);
    assert.deepEqual(parsed.yellowCards, [2, 1]);
    assert.equal(parseSofascoreStatistics({ statistics: [] }), null);
    assert.equal(parseSofascoreStatistics({}), null);
  });
});

describe('parseSofascoreLineups', () => {
  it('separa titulares e reservas e mapeia F -> A', () => {
    const parsed = parseSofascoreLineups({
      home: {
        formation: '4-3-3',
        players: [
          { player: { id: 1, name: 'Goleiro', position: 'G' }, jerseyNumber: 1, substitute: false },
          { player: { id: 9, name: 'Atacante', position: 'F' }, jerseyNumber: 9, substitute: false },
          { player: { id: 20, name: 'Reserva', position: 'M' }, jerseyNumber: 20, substitute: true },
        ],
      },
      away: { formation: '4-4-2', players: [] },
    });
    assert.ok(parsed);
    assert.equal(parsed.home.formation, '4-3-3');
    assert.equal(parsed.home.starting.length, 2);
    assert.equal(parsed.home.starting[1].position, 'A');
    assert.equal(parsed.home.bench.length, 1);
    assert.equal(parseSofascoreLineups({ home: {} }), null);
  });
});

describe('calendar/live — falha do upstream não vira "0 jogos" cacheado', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearProviderCache();
  });

  // Evento ESPN mínimo no formato do scoreboard.
  const espnEvent = {
    id: '401915290',
    date: '2026-12-08T17:45:00Z',
    status: { type: { state: 'pre', completed: false, shortDetail: '12/8 - 2:45 PM' } },
    competitions: [
      {
        league: { id: '775', name: 'Futebol' },
        competitors: [
          { homeAway: 'home', score: null, team: { id: '510', displayName: 'Viking FK', abbreviation: 'VFK' } },
          { homeAway: 'away', score: null, team: { id: '142', displayName: 'Feyenoord Rotterdam', abbreviation: 'FEY' } },
        ],
      },
    ],
  };

  function mockFetchJson(body: unknown): void {
    // O mock responde por URL: bases Sofascore falham (como na vida
    // real, 403/vazio), só o scoreboard ESPN devolve eventos. Sem isso
    // o live() pegaria o corpo ESPN no caminho Sofascore.
    globalThis.fetch = (async (url: string) => {
      if (String(url).includes('sofascore')) throw new Error('Sofascore indisponível');
      return { ok: true, text: async () => JSON.stringify(body) };
    }) as unknown as typeof fetch;
  }

  it('calendar() rejeita quando o ESPN falha (a rota vira 502, não 200 vazio)', async () => {
    clearProviderCache();
    globalThis.fetch = (async () => {
      throw new Error('rede fora');
    }) as unknown as typeof fetch;
    await assert.rejects(sportsProvider.calendar('2026-12-08'), /rede fora/);
  });

  it('calendar() não cacheia o vazio: após a falha, com rede OK, devolve os jogos', async () => {
    clearProviderCache();
    globalThis.fetch = (async () => {
      throw new Error('rede fora');
    }) as unknown as typeof fetch;
    await assert.rejects(sportsProvider.calendar('2026-12-08'));
    mockFetchJson({ events: [espnEvent] });
    const list = await sportsProvider.calendar('2026-12-08');
    assert.equal(list.length, 1);
    assert.equal(list[0].homeTeam.name, 'Viking FK');
    assert.equal(list[0].status, 'notstarted');
  });

  it('live() rejeita quando Sofascore e ESPN falham (não devolve [] como "sem jogos")', async () => {
    clearProviderCache();
    globalThis.fetch = (async () => {
      throw new Error('rede fora');
    }) as unknown as typeof fetch;
    await assert.rejects(sportsProvider.live(), /rede fora/);
  });

  it('live() com ESPN OK (Sofascore fora) devolve só os jogos ao vivo', async () => {
    clearProviderCache();
    const liveEvent = {
      ...espnEvent,
      status: { type: { state: 'in', completed: false, shortDetail: "18'", displayClock: "18'" } },
      competitions: [
        {
          ...espnEvent.competitions[0],
          competitors: [
            { homeAway: 'home', score: '1', team: { id: '1', displayName: 'Barcelona', abbreviation: 'BAR' } },
            { homeAway: 'away', score: '0', team: { id: '2', displayName: 'Espanyol', abbreviation: 'ESP' } },
          ],
        },
      ],
    };
    mockFetchJson({ events: [espnEvent, liveEvent] });
    const list = await sportsProvider.live();
    assert.equal(list.length, 1);
    assert.equal(list[0].homeTeam.name, 'Barcelona');
    assert.equal(list[0].status, 'inprogress');
  });
});
