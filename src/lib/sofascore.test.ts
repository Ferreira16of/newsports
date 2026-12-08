import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import type { Match } from '../types';
import {
  clearSofaMapCache,
  enrichLineupsWithSofaPhotos,
  mergeIncidents,
  normalizeTeamName,
  parseSofaH2H,
  parseSofaIncidents,
  parseSofaLineups,
  parseSofaStatistics,
  resolveSofascoreEventId,
  sofaFetch,
  teamNamesCompatible,
} from './sofascore';

/** Jogo de exemplo validado na investigação: espn-401915290 ↔ 16939023.
 * shortName 'FEY' é o valor REAL da API (fromEspn prefere a
 * abbreviation); o casamento precisa resolver mesmo assim, pelo
 * prefixo "Feyenoord" x "Feyenoord Rotterdam". */
function vikingFeyenoord(): Match {
  return {
    id: 'espn-401915290',
    externalId: '401915290',
    tournament: { id: 7, name: 'UEFA Champions League' },
    round: '6',
    status: 'inprogress',
    statusText: '1º tempo',
    startTimestamp: 1796751900,
    minute: "19'",
    homeTeam: { id: '510', name: 'Viking FK', shortName: 'VFK' },
    awayTeam: { id: '142', name: 'Feyenoord Rotterdam', shortName: 'FEY' },
    homeScore: { current: 2 },
    awayScore: { current: 0 },
  };
}

describe('normalizeTeamName', () => {
  it('tira acento, caixa e pontuação', () => {
    assert.equal(normalizeTeamName('São Paulo FC'), 'sao paulo fc');
    assert.equal(normalizeTeamName('  Viking   FK '), 'viking fk');
    assert.equal(normalizeTeamName(undefined), '');
  });
});

describe('teamNamesCompatible — prefixo com fronteira de palavra (item 5)', () => {
  it('"Feyenoord" casa com "Feyenoord Rotterdam"; a sigla "FEY" não casa', () => {
    assert.equal(teamNamesCompatible('Feyenoord', 'Feyenoord Rotterdam'), true);
    assert.equal(teamNamesCompatible('Feyenoord Rotterdam', 'Feyenoord'), true);
    assert.equal(teamNamesCompatible('FEY', 'Feyenoord'), false);
    assert.equal(teamNamesCompatible('Viking FK', 'Viking FK'), true);
    assert.equal(teamNamesCompatible('São Paulo', 'Sao Paulo FC'), true);
  });
});

describe('parseSofaStatistics', () => {
  // Formato real medido via crawler (investigação §3): statistics[0]
  // period ALL com 7 grupos; overview com posse 49/51, xG 0.63/0.04,
  // big chances 2/0, passes 98/107, accurate passes "83"/"91" (sem %).
  const payload = {
    statistics: [
      {
        period: 'ALL',
        groups: [
          {
            groupName: 'Match overview',
            statisticsItems: [
              { name: 'Ball possession', home: '49%', away: '51%' },
              { name: 'Expected goals (xG)', home: '0.63', away: '0.04' },
              { name: 'Big chances', home: '2', away: '0' },
              { name: 'Total shots', home: '7', away: '1' },
              { name: 'Shots on target', home: '2', away: '0' },
              { name: 'Corner kicks', home: '2', away: '0' },
              { name: 'Fouls', home: '3', away: '2' },
              { name: 'Passes', home: '98', away: '107' },
              { name: 'Accurate passes', home: '83', away: '91' },
            ],
          },
          {
            groupName: 'Shots',
            statisticsItems: [
              { name: 'Total shots', home: '7', away: '1' },
              { name: 'Shots off target', home: '4', away: '1' },
            ],
          },
        ],
      },
      { period: '1ST', groups: [{ groupName: 'Match overview', statisticsItems: [] }] },
    ],
  };

  it('usa o período ALL e preserva os grupos na íntegra', () => {
    const parsed = parseSofaStatistics(payload);
    assert.ok(parsed);
    assert.equal(parsed.groups.length, 2);
    assert.equal(parsed.groups[0].groupName, 'Match overview');
    assert.equal(parsed.groups[0].items.length, 9);
    assert.equal(parsed.groups[1].items[1].name, 'Shots off target');
  });

  it('§11.4: casa "Passes" e "Accurate passes" sem %; big chances entra no flat', () => {
    const parsed = parseSofaStatistics(payload);
    assert.ok(parsed?.flat);
    assert.deepEqual(parsed.flat.possession, [49, 51]);
    assert.deepEqual(parsed.flat.passes, [98, 107]);
    assert.deepEqual(parsed.flat.passAccuracy, [83, 91]);
    assert.deepEqual(parsed.flat.bigChances, [2, 0]);
    assert.deepEqual(parsed.flat.shotsTotal, [7, 1]);
  });

  it('retorna null sem grupos', () => {
    assert.equal(parseSofaStatistics({ statistics: [] }), null);
    assert.equal(parseSofaStatistics({}), null);
    assert.equal(parseSofaStatistics({ statistics: [{ period: 'ALL', groups: [] }] }), null);
  });
});

describe('parseSofaLineups', () => {
  const payload = {
    home: {
      formation: '4-3-3',
      coach: { name: 'Morten Jensen' },
      players: [
        { player: { id: 149479, name: 'Arild Østbø', position: 'G' }, jerseyNumber: '1', shirtNumber: 1, substitute: false, captain: false },
        { player: { id: 111, name: 'Sander Svendsen', position: 'F', rating: 7.4 }, jerseyNumber: '9', shirtNumber: 9, substitute: false },
        { player: { id: 222, name: 'Reserva Um', position: 'M' }, jerseyNumber: '14', shirtNumber: 14, substitute: true },
      ],
    },
    away: {
      formation: '4-3-3',
      coach: { name: 'Robin van Persie' },
      players: [
        { player: { id: 333, name: 'Goleiro Fora', position: 'G' }, jerseyNumber: '1', shirtNumber: 1, substitute: false },
      ],
    },
  };

  it('lê shirtNumber, marca idSource sofascore e preserva rating/capitão', () => {
    const parsed = parseSofaLineups(payload);
    assert.ok(parsed);
    assert.equal(parsed.home.formation, '4-3-3');
    assert.equal(parsed.home.coach, 'Morten Jensen');
    assert.equal(parsed.home.starting[0].number, 1);
    assert.equal(parsed.home.starting[0].idSource, 'sofascore');
    assert.equal(parsed.home.starting[0].sofaId, 149479);
    assert.equal(parsed.home.starting[1].rating, 7.4);
    assert.equal(parsed.home.bench.length, 1);
    assert.equal(parsed.away.starting.length, 1);
  });

  it('retorna null sem jogadores nos dois lados', () => {
    assert.equal(parseSofaLineups({ home: { players: [] }, away: { players: [] } }), null);
    assert.equal(parseSofaLineups({}), null);
  });
});

describe('parseSofaIncidents', () => {
  it('mapeia gol, cartão (incidentClass) e substituição', () => {
    const parsed = parseSofaIncidents([
      { id: 1, incidentType: 'goal', time: 13, isHome: true, player: { name: 'Kristoffer Askildsen' }, homeScore: 1, awayScore: 0 },
      { id: 2, incidentType: 'goal', time: 19, isHome: true, player: { name: 'Peter Christiansen' }, assist1: { name: 'Henrik Bjørdal' }, homeScore: 2, awayScore: 0 },
      { id: 3, incidentType: 'card', incidentClass: 'yellow', time: 34, isHome: false, player: { name: 'Givairo Read' } },
      { id: 4, incidentType: 'card', incidentClass: 'red', time: 71, isHome: true, player: { name: 'Zagueiro' } },
      { id: 5, incidentType: 'substitution', time: 60, isHome: true, playerIn: { name: 'Entra Um' }, playerOut: { name: 'Sai Um' } },
      { id: 6, incidentType: 'period', time: 45, isHome: true, text: 'First half' },
    ]);
    assert.equal(parsed.length, 6);
    assert.equal(parsed[0].type, 'goal');
    assert.equal(parsed[0].homeScore, 1);
    assert.equal(parsed[1].assist1?.name, 'Henrik Bjørdal');
    assert.equal(parsed[2].type, 'yellowCard');
    assert.equal(parsed[3].type, 'redCard');
    assert.equal(parsed[4].type, 'substitution');
    assert.equal(parsed[4].playerIn?.name, 'Entra Um');
    assert.equal(parsed[5].type, 'period');
    assert.deepEqual(parseSofaIncidents([]), []);
    assert.deepEqual(parseSofaIncidents({ incidents: [] }), []);
  });

  it('varDecision vira period (nunca gol): o VAR do Diarra aos 90\'+6 não é lance de gol', () => {
    // Caso real espn-401915290: o Sofascore traz um varDecision
    // (incidentClass "goalAwarded", Diarra, 90'+6) SEM incidente de gol
    // dele — e o placar final é 3-2. Sem semântica confiável para
    // exibir ("gol validado" contradiz o placar), ele some como os
    // marcadores de período; a timeline nunca o mostra como gol.
    const parsed = parseSofaIncidents([
      { id: 109656, incidentType: 'varDecision', incidentClass: 'goalAwarded', time: 90, addedTime: 6, isHome: false, player: { name: 'Gaoussou Diarra' } },
    ]);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].type, 'period');
  });
});

describe('parseSofaH2H', () => {
  it('aceita só eventos com os dois times e placar numérico', () => {
    const parsed = parseSofaH2H({
      events: [
        { id: 1, startTimestamp: 1700000000, tournament: { name: 'UEFA Champions League' }, homeTeam: { name: 'Feyenoord' }, awayTeam: { name: 'Viking FK' }, homeScore: { current: 3 }, awayScore: { current: 1 } },
        { id: 2, startTimestamp: 1600000000, homeTeam: { name: 'Feyenoord' }, awayTeam: { name: 'Viking FK' }, homeScore: {}, awayScore: {} },
      ],
    });
    assert.ok(parsed);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].homeScore, 3);
    assert.equal(parsed[0].tournament, 'UEFA Champions League');
    assert.equal(parseSofaH2H({ events: [] }), null);
    assert.equal(parseSofaH2H({}), null);
  });
});

describe('enrichLineupsWithSofaPhotos', () => {
  it('casa por nome normalizado + número e passa a formação da fonte', () => {
    const espn = {
      home: {
        formation: '',
        starting: [
          { id: '149479', name: 'Arild Østbø', number: 1, position: 'G' as const },
          { id: '999', name: 'Sem Par', number: 9, position: 'A' as const },
        ],
        bench: [],
      },
      away: { formation: '', starting: [], bench: [] },
    };
    const sofa = {
      home: {
        formation: '4-3-3',
        starting: [
          { id: 149479, name: 'Arild Østbø', number: 1, position: 'G' as const, sofaId: 149479, idSource: 'sofascore' as const },
        ],
        bench: [],
      },
      away: { formation: '4-3-3', starting: [], bench: [] },
    };
    const out = enrichLineupsWithSofaPhotos(espn, sofa);
    assert.equal(out.home.formation, '4-3-3');
    assert.equal(out.home.starting[0].sofaId, 149479);
    assert.equal(out.home.starting[1].sofaId, undefined);
  });
});

describe('mergeIncidents', () => {
  it('une ESPN + Sofascore sem duplicar o mesmo lance', () => {
    const espn = [
      { id: 'e1', type: 'goal' as const, time: 13, isHome: true, player: { name: 'Kristoffer Askildsen' }, homeScore: 1, awayScore: 0 },
    ];
    const sofa = [
      { id: 1, type: 'goal' as const, time: 13, isHome: true, player: { name: 'Kristoffer Askildsen' }, homeScore: 1, awayScore: 0 },
      { id: 2, type: 'yellowCard' as const, time: 34, isHome: false, player: { name: 'Givairo Read' } },
    ];
    const merged = mergeIncidents(espn, sofa);
    assert.equal(merged.length, 2);
    assert.equal(merged[1].type, 'yellowCard');
  });

  it('±1\' entre fontes: o mesmo gol (ESPN 24\' x Sofascore 25\' do Read) vira um só', () => {
    const espn = [
      { id: 'e1', type: 'goal' as const, time: 24, isHome: false, player: { name: 'Givairo Read' } },
    ];
    const sofa = [
      { id: 9, type: 'goal' as const, time: 25, isHome: false, player: { name: 'Givairo Read' }, homeScore: 2, awayScore: 1 },
    ];
    const merged = mergeIncidents(espn, sofa);
    assert.equal(merged.length, 1);
    // O placar corrido do Sofascore é copiado para o lance mantido.
    assert.equal(merged[0].homeScore, 2);
    assert.equal(merged[0].awayScore, 1);
  });

  it('dois gols do mesmo jogador com 1\' de diferença NA MESMA fonte continuam sendo dois', () => {
    const espn = [
      { id: 'e1', type: 'goal' as const, time: 24, isHome: false, player: { name: 'Givairo Read' } },
      { id: 'e2', type: 'goal' as const, time: 25, isHome: false, player: { name: 'Givairo Read' } },
    ];
    assert.equal(mergeIncidents(espn, []).length, 2);
  });
});

describe('resolveSofascoreEventId — mapeamento por IDs (fetch mockado)', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearSofaMapCache();
  });

  const liveList = {
    events: [
      {
        id: 16939023,
        startTimestamp: 1796751900,
        homeTeam: { id: 1164, name: 'Viking FK' },
        awayTeam: { id: 2959, name: 'Feyenoord' },
        tournament: { id: 138314, name: 'UEFA Champions League' },
        uniqueTournament: { id: 7, name: 'UEFA Champions League' },
      },
      {
        id: 99999999,
        startTimestamp: 1796751900,
        homeTeam: { id: 1, name: 'Viking FK II' },
        awayTeam: { id: 2, name: 'Feyenoord U19' },
        tournament: { id: 3, name: 'Eliteserien 2' },
        uniqueTournament: { id: 4, name: 'Eliteserien 2' },
      },
    ],
  };

  function mockFetch(handler: (url: string) => unknown) {
    globalThis.fetch = (async (url: string) => ({
      ok: true,
      json: async () => handler(url),
    })) as unknown as typeof fetch;
  }

  it('casa por times + timestamp + torneio e ignora o homônimo (Viking FK II)', async () => {
    mockFetch(() => liveList);
    const id = await resolveSofascoreEventId(vikingFeyenoord());
    assert.equal(id, 16939023);
  });

  it('resolve com o shortName REAL da API (FEY): "Feyenoord" casa por prefixo (item 5)', async () => {
    // Regressão: o fixture antigo usava shortName 'Feyenoord' e o
    // teste passava; a API real traz 'FEY' (abbreviation) e o
    // casamento falhava — o enriquecimento inteiro caía (sem grupos,
    // sem H2H, sem fotos Sofascore, sem substituições do Sofascore).
    mockFetch(() => liveList);
    const match = vikingFeyenoord();
    assert.equal(match.awayTeam.shortName, 'FEY');
    const id = await resolveSofascoreEventId(match);
    assert.equal(id, 16939023);
  });

  it('id numérico já é Sofascore — retorna direto sem fetch', async () => {
    let calls = 0;
    mockFetch(() => {
      calls += 1;
      return liveList;
    });
    const match = vikingFeyenoord();
    const id = await resolveSofascoreEventId({ ...match, id: '16939023' });
    assert.equal(id, 16939023);
    assert.equal(calls, 0);
  });

  it('timestamp diferente não casa — retorna null, nunca adivinha', async () => {
    mockFetch(() => liveList);
    const match = vikingFeyenoord();
    const id = await resolveSofascoreEventId({ ...match, startTimestamp: 1796751900 + 3600 });
    assert.equal(id, null);
  });

  it('sofaFetch retorna null em HTTP não-OK e em exceção', async () => {
    globalThis.fetch = (async () => ({ ok: false, json: async () => ({}) })) as unknown as typeof fetch;
    assert.equal(await sofaFetch('/event/1/statistics'), null);
    globalThis.fetch = (async () => {
      throw new Error('rede caiu');
    }) as unknown as typeof fetch;
    assert.equal(await sofaFetch('/event/1/statistics'), null);
  });
});
