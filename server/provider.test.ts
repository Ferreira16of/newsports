// New Sports — testes do provider (mapeamento puro, sem rede).
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  clearProviderCache,
  dedupeIncidents,
  fromEspn,
  fromSofascore,
  mergeMatchIncidents,
  parseEspnClock,
  parseEspnSubstitutions,
  parseSofascoreLineups,
  parseSofascoreStatistics,
  reconcileGoalsWithScore,
  sportsProvider,
} from './provider.js';
import type { Incident } from '../src/types.js';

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
  it('§3.1: casa "Passes" (não só "Total passes") e "Accurate passes" sem %', () => {
    const parsed = parseSofascoreStatistics({
      statistics: [
        {
          period: 'ALL',
          groups: [
            {
              groupName: 'Passes',
              statisticsItems: [
                { name: 'Passes', home: '98', away: '107' },
                { name: 'Accurate passes', home: '83', away: '91' },
              ],
            },
          ],
        },
      ],
    });
    assert.ok(parsed);
    assert.deepEqual(parsed.passes, [98, 107]);
    assert.deepEqual(parsed.passAccuracy, [83, 91]);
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
  it('§3.1: lê shirtNumber (number) e ignora jerseyNumber string', () => {
    const parsed = parseSofascoreLineups({
      home: {
        formation: '4-3-3',
        players: [
          // Formato real: jerseyNumber é string, o número está em shirtNumber.
          { player: { id: 149479, name: 'Arild Østbø', position: 'G' }, jerseyNumber: '1', shirtNumber: 1, substitute: false },
          { player: { id: 999, name: 'Sem shirt', position: 'D' }, jerseyNumber: '27', substitute: false },
        ],
      },
      away: { formation: '4-4-2', players: [] },
    });
    assert.ok(parsed);
    assert.equal(parsed.home.starting[0].number, 1);
    assert.equal(parsed.home.starting[1].number, 27);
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

  it('calendar() pede limit=500 ao ESPN e devolve mais de 100 jogos quando a fonte tem', async () => {
    // Regressão do "100 jogos" cravado no fim de semana: o scoreboard
    // sem limit corta em 100; com limit=500, 173 eventos voltam 173.
    clearProviderCache();
    const seenUrls: string[] = [];
    const many = Array.from({ length: 173 }, (_, i) => ({
      ...espnEvent,
      id: `401900${String(i).padStart(3, '0')}`,
    }));
    globalThis.fetch = (async (url: string) => {
      if (String(url).includes('sofascore')) throw new Error('Sofascore indisponível');
      seenUrls.push(String(url));
      return { ok: true, text: async () => JSON.stringify({ events: many }) };
    }) as unknown as typeof fetch;
    const list = await sportsProvider.calendar('2026-12-05');
    assert.equal(list.length, 173);
    assert.ok(seenUrls.some((u) => u.includes('limit=500')), `URL sem limit=500: ${seenUrls.join(', ')}`);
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

describe('fromEspn — logos do summary + incidentes (caso espn-401915290)', () => {
  // Formato REAL do summary ESPN 2026-12-08: o time NÃO traz `logo`
  // (string, como no scoreboard) e sim `logos` (array com href); o detalhe
  // não traz `id`/`type`/`athletesInvolved` e sim `scoringPlay` +
  // `participants[0].athlete.displayName`.
  const summaryCompetition = {
    date: '2026-12-08T17:45:00Z',
    league: { id: '775', name: 'UEFA Champions League', slug: 'uefa.champions' },
    competitors: [
      {
        homeAway: 'home',
        score: '1',
        team: {
          id: '510',
          displayName: 'Viking FK',
          abbreviation: 'VFK',
          logos: [
            { href: 'https://a.espncdn.com/i/teamlogos/soccer/500/510.png', rel: ['full', 'default'] },
            { href: 'https://a.espncdn.com/i/teamlogos/soccer/500-dark/510.png', rel: ['full', 'dark'] },
          ],
        },
      },
      {
        homeAway: 'away',
        score: '0',
        team: {
          id: '142',
          displayName: 'Feyenoord Rotterdam',
          abbreviation: 'FEY',
          logos: [
            { href: 'https://a.espncdn.com/i/teamlogos/soccer/500/142.png', rel: ['full', 'default'] },
            { href: 'https://a.espncdn.com/i/teamlogos/soccer/500-dark/142.png', rel: ['full', 'dark'] },
          ],
        },
      },
    ],
    status: {
      type: { state: 'in', completed: false, detail: "20'", shortDetail: "20'", displayClock: "20'" },
    },
    details: [
      {
        clock: { value: 738, displayValue: "13'" },
        scoringPlay: true,
        team: { id: '510' },
        participants: [{ athlete: { id: '280963', displayName: 'Kristoffer Askildsen' } }],
      },
    ],
  };

  it('detalhe ESPN inclui as logos (lidas de team.logos, mesmas URLs do live)', () => {
    const m = fromEspn({
      id: '401915290',
      competitions: [summaryCompetition],
      status: summaryCompetition.status,
      date: summaryCompetition.date,
      league: { id: '775', name: 'UEFA Champions League' },
    });
    assert.equal(m.homeTeam.logo, 'https://a.espncdn.com/i/teamlogos/soccer/500/510.png');
    assert.equal(m.awayTeam.logo, 'https://a.espncdn.com/i/teamlogos/soccer/500/142.png');
  });

  it('sem logo nem logos, constrói a URL do CDN a partir do id do time; sem id numérico, fica undefined', () => {
    const noLogo = (id: string): Record<string, unknown> => ({
      id: '401915290',
      competitions: [
        {
          ...summaryCompetition,
          competitors: [
            { homeAway: 'home', score: '1', team: { id, displayName: 'Viking FK', abbreviation: 'VFK' } },
            { homeAway: 'away', score: '0', team: { id: 'XYZ', displayName: 'Feyenoord Rotterdam', abbreviation: 'FEY' } },
          ],
        },
      ],
      status: summaryCompetition.status,
      date: summaryCompetition.date,
    });
    const m = fromEspn(noLogo('510'));
    assert.equal(m.homeTeam.logo, 'https://a.espncdn.com/i/teamlogos/soccer/500/510.png');
    assert.equal(m.awayTeam.logo, undefined);
  });

  it('gol do summary vira incidente com id espn-detail-0-738, aos 13, com o artilheiro', () => {
    const m = fromEspn({
      id: '401915290',
      competitions: [summaryCompetition],
      status: summaryCompetition.status,
      date: summaryCompetition.date,
      league: { id: '775', name: 'UEFA Champions League' },
    });
    const incidents = m.incidents ?? [];
    assert.equal(incidents.length, 1);
    const goal = incidents[0];
    assert.equal(goal.id, 'espn-detail-0-738');
    assert.equal(goal.type, 'goal');
    assert.equal(goal.time, 13); // displayValue "13'" da ESPN vence o piso de 738s (12)
    assert.equal(goal.isHome, true);
    assert.equal(goal.player?.name, 'Kristoffer Askildsen');
  });
});

describe('incidents() ESPN — lances do objeto do jogo + dedup com persistidos', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearProviderCache();
  });

  const summaryBody = {
    header: {
      id: '401915290',
      competitions: [
        {
          date: '2026-12-08T17:45:00Z',
          league: { id: '775', name: 'UEFA Champions League', slug: 'uefa.champions' },
          competitors: [
            {
              homeAway: 'home',
              score: '1',
              team: {
                id: '510',
                displayName: 'Viking FK',
                abbreviation: 'VFK',
                logos: [
                  { href: 'https://a.espncdn.com/i/teamlogos/soccer/500/510.png', rel: ['full', 'default'] },
                ],
              },
            },
            {
              homeAway: 'away',
              score: '0',
              team: {
                id: '142',
                displayName: 'Feyenoord Rotterdam',
                abbreviation: 'FEY',
                logos: [
                  { href: 'https://a.espncdn.com/i/teamlogos/soccer/500/142.png', rel: ['full', 'default'] },
                ],
              },
            },
          ],
          status: {
            type: { state: 'in', completed: false, detail: "20'", shortDetail: "20'", displayClock: "20'" },
          },
          details: [
            {
              clock: { value: 738, displayValue: "13'" },
              scoringPlay: true,
              team: { id: '510' },
              participants: [{ athlete: { id: '280963', displayName: 'Kristoffer Askildsen' } }],
            },
          ],
        },
      ],
      league: { id: '775', name: 'UEFA Champions League' },
    },
  };

  it('o gol do objeto do jogo aparece no endpoint (a linha do tempo o exibe)', async () => {
    clearProviderCache();
    // O Supabase real não participa do teste: aponta para um destino
    // morto e o provider cai no catch (só os lances do objeto voltam).
    const savedUrl = process.env.SUPABASE_URL;
    const savedKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.SUPABASE_URL = 'http://127.0.0.1:1';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key';
    try {
      globalThis.fetch = (async (url: string) => {
        if (String(url).includes('/summary?')) {
          return { ok: true, text: async () => JSON.stringify(summaryBody) };
        }
        throw new Error(`fetch inesperado em ${url}`);
      }) as unknown as typeof fetch;
      const list = await sportsProvider.incidents('espn-401915290');
      assert.equal(list.length, 1);
      assert.equal(list[0].id, 'espn-detail-0-738');
      assert.equal(list[0].type, 'goal');
      assert.equal(list[0].time, 13); // displayValue "13'" da ESPN vence o piso de 738s (12)
      assert.equal(list[0].isHome, true);
      assert.equal(list[0].player?.name, 'Kristoffer Askildsen');
    } finally {
      if (savedUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = savedUrl;
      if (savedKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = savedKey;
    }
  });

  it('dedup: mesmo lance no objeto e persistido aparece uma só vez', () => {
    const goal: Incident = {
      id: 'espn-detail-0-738',
      type: 'goal',
      time: 12,
      isHome: true,
      player: { name: 'Kristoffer Askildsen' },
    };
    const storedCopy: Incident = { ...goal };
    assert.equal(mergeMatchIncidents([goal], [storedCopy]).length, 1);
    // Mesmo lance com id diferente (outra fonte) também funde.
    const storedOtherId: Incident = { ...goal, id: 'espn-detail-738' };
    assert.equal(mergeMatchIncidents([goal], [storedOtherId]).length, 1);
    // Lances distintos no mesmo minuto, para jogadores diferentes, ficam.
    const otherGoal: Incident = {
      id: 'espn-detail-1-738',
      type: 'goal',
      time: 12,
      isHome: true,
      player: { name: 'Outro Jogador' },
    };
    assert.equal(dedupeIncidents([goal, otherGoal]).length, 2);
    assert.equal(dedupeIncidents([goal, goal]).length, 1);
  });
});

describe('parseEspnClock — minuto pelo displayValue da ESPN', () => {
  it('"13\'" vence o piso de 738s (12\')', () => {
    assert.deepEqual(parseEspnClock({ value: 738, displayValue: "13'" }), { time: 13 });
  });
  it('"90\' +3\'" vira tempo 90 com acréscimo 3', () => {
    assert.deepEqual(parseEspnClock({ value: 5612, displayValue: "90'+3'" }), { time: 90, addedTime: 3 });
  });
  it('sem displayValue, o piso de value/60 continua valendo', () => {
    assert.deepEqual(parseEspnClock({ value: 1467 }), { time: 24 });
    assert.deepEqual(parseEspnClock({}), { time: 0 });
  });
});

describe('parseEspnSubstitutions — substituições dos rosters (item 1)', () => {
  // Forma REAL do summary 2026-12-08: subbedIn/subbedOut + plays[]
  // com substitution:true + subbedOutFor.athlete (quem entrou).
  const summary = {
    rosters: [
      {
        homeAway: 'home',
        roster: [
          {
            starter: true,
            athlete: { id: '186172', fullName: 'Henrik Bjørdal' },
            subbedOut: true,
            subbedOutFor: { athlete: { id: '320678', displayName: 'Simen Kvia-Egeskog' } },
            plays: [{ clock: { displayValue: "71'" }, substitution: true }],
          },
          {
            starter: false,
            athlete: { id: '320678', fullName: 'Simen Kvia-Egeskog' },
            subbedIn: true,
            plays: [{ clock: { displayValue: "71'" }, substitution: true }],
          },
          {
            starter: true,
            athlete: { id: '164279', fullName: 'Zlatko Tripic' },
            subbedOut: true,
            subbedOutFor: { athlete: { id: '186071', displayName: 'Viljar Vevatne' } },
            plays: [{ clock: { displayValue: "90'+3'" }, substitution: true }],
          },
          {
            starter: false,
            athlete: { id: '186071', fullName: 'Viljar Vevatne' },
            subbedIn: true,
            plays: [{ clock: { displayValue: "90'+3'" }, substitution: true }],
          },
        ],
      },
      {
        homeAway: 'away',
        roster: [
          {
            starter: true,
            athlete: { id: '415969', fullName: 'Jerayno Schaken' },
            subbedOut: true,
            subbedOutFor: { athlete: { id: '402344', displayName: 'Gaoussou Diarra' } },
            plays: [{ clock: { displayValue: "79'" }, substitution: true }],
          },
          {
            starter: false,
            athlete: { id: '402344', fullName: 'Gaoussou Diarra' },
            subbedIn: true,
            plays: [{ clock: { displayValue: "79'" }, substitution: true }],
          },
          {
            starter: false,
            athlete: { id: '415052', fullName: 'Shaqueel Van Persie' },
            subbedIn: true,
            plays: [{ clock: { displayValue: "79'" }, substitution: true }],
          },
        ],
      },
    ],
  };

  it('emite uma substituição por troca, com entra/sai e minuto (90\' +3\' incluído)', () => {
    const subs = parseEspnSubstitutions(summary);
    assert.equal(subs.length, 3);
    const bjordal = subs.find((s) => s.playerOut?.name === 'Henrik Bjørdal');
    assert.ok(bjordal);
    assert.equal(bjordal.type, 'substitution');
    assert.equal(bjordal.time, 71);
    assert.equal(bjordal.playerIn?.name, 'Simen Kvia-Egeskog');
    assert.equal(bjordal.isHome, true);
    const tripic = subs.find((s) => s.playerOut?.name === 'Zlatko Tripic');
    assert.ok(tripic);
    assert.equal(tripic.time, 90);
    assert.equal(tripic.addedTime, 3);
    // Diarra entrou aos 79' — o espelho subbedIn não duplica o lance.
    const diarra = subs.find((s) => s.playerIn?.name === 'Gaoussou Diarra');
    assert.ok(diarra);
    assert.equal(diarra.time, 79);
    assert.equal(diarra.playerOut?.name, 'Jerayno Schaken');
    assert.equal(diarra.isHome, false);
  });

  it('sem subbedOutFor e com 2+ reservas no mesmo minuto, não adivinha o pareamento', () => {
    const ambiguous = {
      rosters: [
        {
          homeAway: 'away',
          roster: [
            {
              starter: true,
              athlete: { id: '1', fullName: 'Sai Um' },
              subbedOut: true,
              plays: [{ clock: { displayValue: "79'" }, substitution: true }],
            },
            {
              starter: false,
              athlete: { id: '2', fullName: 'Entra Um' },
              subbedIn: true,
              plays: [{ clock: { displayValue: "79'" }, substitution: true }],
            },
            {
              starter: false,
              athlete: { id: '3', fullName: 'Entra Dois' },
              subbedIn: true,
              plays: [{ clock: { displayValue: "79'" }, substitution: true }],
            },
          ],
        },
      ],
    };
    assert.equal(parseEspnSubstitutions(ambiguous).length, 0);
  });

  it('sem rosters/plays (fixture recortado), retorna [] — nunca inventa', () => {
    assert.deepEqual(parseEspnSubstitutions({}), []);
    assert.deepEqual(parseEspnSubstitutions({ rosters: [] }), []);
  });
});

describe('dedupeIncidents — substituições no mesmo minuto não colapsam', () => {
  it('tripla do Feyenoord aos 79\' (van Persie, Diarra, Zechiël) fica inteira', () => {
    const subs: Incident[] = [
      { id: 's1', type: 'substitution', time: 79, isHome: false, playerIn: { name: 'Shaqueel Van Persie' }, playerOut: { name: 'Nacho Ferri' } },
      { id: 's2', type: 'substitution', time: 79, isHome: false, playerIn: { name: 'Gaoussou Diarra' }, playerOut: { name: 'Jerayno Schaken' } },
      { id: 's3', type: 'substitution', time: 79, isHome: false, playerIn: { name: 'Gjivai Zechiël' }, playerOut: { name: 'Charles Vanhoutte' } },
    ];
    assert.equal(dedupeIncidents(subs).length, 3);
    // A mesma tripla, com a linha persistida (player = quem entrou),
    // funde com a fresca — sem duplicar.
    const stored: Incident[] = subs.map((s) => ({
      id: `stored-${String(s.id)}`,
      type: 'substitution' as const,
      time: 79,
      isHome: false,
      player: { name: s.playerIn?.name ?? '' },
    }));
    assert.equal(mergeMatchIncidents(subs, stored).length, 3);
  });
});

describe('reconcileGoalsWithScore — gol fantasma não sobrevive ao placar (item 1)', () => {
  // Caso real espn-401915290: 5 gols da fonte (3x2) + o gol transitório
  // do Diarra aos 90', que a ESPN corrigiu mas o match_events guardou.
  const goal = (id: string, time: number, isHome: boolean, player: string): Incident => ({
    id,
    type: 'goal',
    time,
    isHome,
    player: { name: player },
  });
  const source = [
    goal('espn-detail-0-738', 13, true, 'Kristoffer Askildsen'),
    goal('espn-detail-1-1128', 19, true, 'Peter Christiansen'),
    goal('espn-detail-2-1467', 25, false, 'Givairo Read'),
    goal('espn-detail-3-4614', 77, true, 'Gianni Stensness'),
    goal('espn-detail-4-5219', 87, false, 'Luciano Valente'),
  ];
  const ghost = goal('espn-detail-5-5400', 90, false, 'Gaoussou Diarra');
  const sourceIds = new Set(source.map((g) => String(g.id)));

  it('descarta o gol só-persistido que excede o placar e mantém os 5 da fonte', () => {
    const out = reconcileGoalsWithScore([...source, ghost], 3, 2, sourceIds);
    assert.equal(out.length, 5);
    assert.ok(!out.some((i) => i.player?.name === 'Gaoussou Diarra'));
  });

  it('sem excedente, nada é cortado', () => {
    assert.equal(reconcileGoalsWithScore(source, 3, 2, sourceIds).length, 5);
  });

  it('sem placar conhecido, nada é cortado (nunca esconde dado por falta de placar)', () => {
    assert.equal(reconcileGoalsWithScore([...source, ghost], undefined, 2, sourceIds).length, 6);
  });

  it('se a própria fonte exceder o placar, corta o gol mais recente dela', () => {
    const extra = goal('espn-detail-9-9999', 90, true, 'Outro Jogador');
    const out = reconcileGoalsWithScore([...source, extra], 3, 2, new Set([...sourceIds, String(extra.id)]));
    assert.equal(out.length, 5);
    assert.ok(!out.some((i) => i.player?.name === 'Outro Jogador'));
  });
});
