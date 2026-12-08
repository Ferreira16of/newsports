import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { Incident, Match, MatchStats } from '../types';
import { playerPhotoUrls } from './match';
import {
  clearSofaMapCache,
  enrichLineupsWithSofaPhotos,
  espnStatsToGroups,
  mergeIncidents,
  normalizeTeamName,
  parseScheduledTournaments,
  parseSofaH2H,
  parseSofaIncidents,
  parseSofaLineups,
  parseSofaStatistics,
  resolveMatchStats,
  resolveSofascoreEventId,
  resolveUniqueTournamentId,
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
    // "Accurate passes" é CONTAGEM, não %: a precisão é derivada
    // (100*83/98 ≈ 85, 100*91/107 ≈ 85) — jogar a contagem crua no
    // flat faria o cartão mostrar "83%" e "91%" como se fossem a
    // precisão, e "327%" no jogo final.
    assert.deepEqual(parsed.flat.passAccuracy, [85, 85]);
    assert.deepEqual(parsed.flat.bigChances, [2, 0]);
    assert.deepEqual(parsed.flat.shotsTotal, [7, 1]);
  });

  it('Rodada 3: precisão derivada do fixture final (327/473 de 395/538 → 83/88), nunca a contagem crua', () => {
    const parsed = parseSofaStatistics(loadFixture('sofascore-statistics-16939023.json'));
    assert.ok(parsed?.flat);
    assert.deepEqual(parsed.flat.passes, [395, 538]);
    assert.deepEqual(parsed.flat.passAccuracy, [83, 88]);
    // Os grupos continuam com a contagem crua (é o dado do Sofascore).
    const passesGroup = parsed.groups.find((g) => g.groupName === 'Passes');
    assert.deepEqual(passesGroup?.items.find((i) => i.name === 'Accurate passes'), { name: 'Accurate passes', home: 327, away: 473 });
  });

  it('Rodada 3: sem total de passes, não inventa % (o flat fica null e a ESPN vale por inteiro)', () => {
    const noTotal = {
      statistics: [
        {
          period: 'ALL',
          groups: [
            { groupName: 'Passes', statisticsItems: [{ name: 'Accurate passes', home: '10', away: '20' }] },
          ],
        },
      ],
    };
    const parsed = parseSofaStatistics(noTotal);
    assert.ok(parsed);
    assert.equal(parsed.flat, null);
    // O grupo continua com a contagem crua do Sofascore.
    assert.deepEqual(parsed.groups[0].items, [{ name: 'Accurate passes', home: 10, away: 20 }]);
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

/** Jogo encerrado, no formato REAL do endpoint certo (crawler
 * 2026-12-08 20:44 UTC): /unique-tournament/7/scheduled-events/
 * 2026-12-08 traz o Viking x Feyenoord encerrado (3-2) como primeiro
 * evento. O path antigo /sport/football/scheduled-events/<data> dá
 * 404 — o mock registra as URLs para provar que ele não é chamado. */
function finishedVikingEvent() {
  return {
    id: 16939023,
    startTimestamp: 1796751900,
    status: { code: 100, type: 'finished', description: 'Ended' },
    homeTeam: { id: 1164, name: 'Viking FK', shortName: 'Viking' },
    awayTeam: { id: 2959, name: 'Feyenoord', shortName: 'Feyenoord' },
    tournament: { id: 138314, name: 'UEFA Champions League' },
    uniqueTournament: { id: 7, name: 'UEFA Champions League' },
    homeScore: { current: 3 },
    awayScore: { current: 2 },
  };
}

describe('parseScheduledTournaments', () => {
  it('lê uniqueTournament.{id,name} e hasNextPage (formato real do crawler)', () => {
    const parsed = parseScheduledTournaments({
      scheduled: [
        { tournament: { name: 'UEFA Champions League' }, uniqueTournament: { id: 7, name: 'UEFA Champions League' } },
        { tournament: { name: 'Serie A' }, uniqueTournament: { id: 23, name: 'Serie A' } },
        { tournament: { name: 'Sem id' }, uniqueTournament: { name: 'Sem id' } },
      ],
      hasNextPage: true,
    });
    assert.equal(parsed.entries.length, 2);
    assert.deepEqual(parsed.entries[0], { id: 7, name: 'UEFA Champions League' });
    assert.equal(parsed.hasNextPage, true);
    assert.deepEqual(parseScheduledTournaments({}), { entries: [], hasNextPage: false });
    assert.deepEqual(parseScheduledTournaments(null), { entries: [], hasNextPage: false });
  });
});

describe('resolveSofascoreEventId — jogo encerrado via unique-tournament (path novo)', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearSofaMapCache();
  });

  /** Mock que responde como o Sofascore real: o path antigo 404
   * (ok: false), scheduled-tournaments com a UCL na página 1 e o
   * scheduled-events do UCL com o jogo encerrado. */
  function mockSofaReal(requested: string[]) {
    globalThis.fetch = (async (url: string) => {
      requested.push(url);
      if (url.includes('/sport/football/scheduled-events/')) {
        return { ok: false, json: async () => ({}) };
      }
      if (url.includes('/sport/football/scheduled-tournaments/2026-12-08/page/1')) {
        return {
          ok: true,
          json: async () => ({
            scheduled: [
              { tournament: { name: 'UEFA Champions League' }, uniqueTournament: { id: 7, name: 'UEFA Champions League' } },
            ],
            hasNextPage: true,
          }),
        };
      }
      if (url.includes('/unique-tournament/7/scheduled-events/2026-12-08')) {
        return { ok: true, json: async () => ({ events: [finishedVikingEvent()] }) };
      }
      return { ok: true, json: async () => ({ events: [] }) };
    }) as unknown as typeof fetch;
  }

  it('encerrado hoje resolve 16939023 sem tocar no path antigo (404)', async () => {
    const requested: string[] = [];
    mockSofaReal(requested);
    const match = { ...vikingFeyenoord(), status: 'finished' as const, statusText: 'Fim de jogo', minute: undefined };
    const id = await resolveSofascoreEventId(match);
    assert.equal(id, 16939023);
    assert.ok(requested.some((u) => u.includes('/unique-tournament/7/scheduled-events/2026-12-08')));
    assert.equal(requested.filter((u) => u.includes('/sport/football/scheduled-events/')).length, 0);
  });

  it('torneio fora da lista do dia: null, sem adivinhar', async () => {
    const requested: string[] = [];
    mockSofaReal(requested);
    const match = { ...vikingFeyenoord(), status: 'finished' as const, tournament: { id: 999, name: 'Liga Que Não Existe' } };
    assert.equal(await resolveSofascoreEventId(match), null);
  });

  it('resolveUniqueTournamentId acha o id na página 1 e respeita hasNextPage', async () => {
    const requested: string[] = [];
    mockSofaReal(requested);
    assert.equal(await resolveUniqueTournamentId('2026-12-08', 'UEFA Champions League'), 7);
    assert.equal(await resolveUniqueTournamentId('2026-12-08', 'Liga Que Não Existe'), null);
    // Sem o torneio na página 1 e com hasNextPage, tentaria a página 2.
    assert.ok(requested.some((u) => u.includes('/scheduled-tournaments/2026-12-08/page/2')));
  });
});

/** MatchStats do jogo encerrado 401882444 (Athletic Club x Alavés),
 * valores REAIS do fixture server/fixtures/espn-summary-401882444-
 * finished.json — a conversão fixture → MatchStats já é provada em
 * server/espn-summary.test.ts ("encerrado (401882444)"). */
function finishedEspnStats(): MatchStats {
  return {
    possession: [72.6, 27.4],
    shotsTotal: [19, 6],
    shotsOnTarget: [9, 3],
    corners: [9, 1],
    fouls: [10, 5],
    yellowCards: [2, 3],
    redCards: [0, 0],
    passes: [669, 249],
    passAccuracy: [90, 70],
  };
}

describe('espnStatsToGroups — cartões por grupo a partir da ESPN', () => {
  it('agrupa os 9 campos reais em 5 categorias, com os valores do fixture encerrado', () => {
    const groups = espnStatsToGroups(finishedEspnStats());
    assert.deepEqual(groups.map((g) => g.groupName), ['Match overview', 'Shots', 'Attack', 'Passes', 'Defending']);
    const overview = groups[0].items;
    assert.deepEqual(overview.find((i) => i.name === 'Ball possession'), { name: 'Ball possession', home: 72.6, away: 27.4 });
    assert.deepEqual(overview.find((i) => i.name === 'Total shots'), { name: 'Total shots', home: 19, away: 6 });
    assert.deepEqual(groups[3].items, [
      { name: 'Passes', home: 669, away: 249 },
      { name: 'Accurate passes', home: 90, away: 70 },
    ]);
    assert.deepEqual(groups[4].items.find((i) => i.name === 'Yellow cards'), { name: 'Yellow cards', home: 2, away: 3 });
  });

  it('bigChances/xG ausentes não viram 0 — os itens nem existem; sem Goleiro nem Duelos', () => {
    const groups = espnStatsToGroups(finishedEspnStats());
    const names = groups.flatMap((g) => g.items.map((i) => i.name.toLowerCase()));
    assert.equal(names.includes('big chances'), false);
    assert.equal(names.some((n) => n.includes('xg') || n.includes('expected goals')), false);
    assert.equal(groups.some((g) => g.groupName === 'Goalkeeping'), false);
    assert.equal(groups.some((g) => g.groupName === 'Duels'), false);
    // 0 cartões vermelhos é dado real (não ausência): a linha existe, com 0.
    assert.deepEqual(groups[4].items.find((i) => i.name === 'Red cards'), { name: 'Red cards', home: 0, away: 0 });
  });

  it('stats null vira [] (o componente nem é montado)', () => {
    assert.deepEqual(espnStatsToGroups(null), []);
  });
});

/**
 * Rodada 3, item 1 — fotos do Viking no jogo encerrado, com DADOS
 * REAIS (a rodada 2 provava só o mecanismo, com ids ilustrativos, o
 * nome errado "Sander Daland" — o certo é Jesper Daland — e o id
 * 149479 usado como sofaId, que na verdade é o id ESPN do Østbø).
 *
 * Fontes (todas verificadas 2026-12-08 ~21:00 UTC):
 * - ESPN: `GET /api/match/espn-401915290/lineups` em produção (o
 *   objeto exato que o navegador recebe: id de atleta ESPN + nome +
 *   camisa + formationPlace).
 * - Sofascore: `GET /event/16939023/lineups` via crawler (11
 *   titulares por lado com `player.id` real + 2 lesionados do Viking
 *   com `type: 'missing'`).
 * - Fotos: o Sofascore TEM foto de Østbø (35769 — /player/35769/
 *   image devolve 200 binário), Askildsen (954855) e Daland (958915)
 *   (páginas de jogador trazem a imagem em `img.sofascore.com`) e
 *   de Nacho Ferri (1196903) — o controle do Feyenoord que aparece
 *   com iniciais no navegador embora tenha foto no Sofascore.
 *
 * Diagnóstico que estes testes sustentam: com os dados reais, o
 * mapeamento resolve 16939023 e o merge anexa o sofaId aos 11
 * titulares do Viking (e a 10/11 do Feyenoord). O 0/11 visto no
 * navegador real às 17h58 NÃO vem de dado ausente nem do merge — vem
 * do caminho Sofascore não entregar no navegador naquele momento
 * (fetch bloqueado ou `<img>` bloqueado; os logs `[sofascore]` do
 * console dizem qual). A única mudança de código nesta rodada para o
 * caminho da foto é o host da imagem: `img.sofascore.com`, o CDN que
 * o próprio Sofascore usa nas páginas de jogador, em vez de
 * `www.sofascore.com` (host da API, atrás do challenge).
 */

/** Payload REAL de /event/16939023/lineups (crawler 2026-12-08
 * 21:00 UTC), recortado para os campos que o parser lê. O payload
 * completo traz `statistics` por jogador e NÃO traz `formation` nem
 * `coach` nos lados — por isso eles ficam fora daqui (nunca inventar
 * campo que a fonte não trouxe). */
function sofaLineupsPayloadReal() {
  const p = (id: number, name: string, position: string, shirtNumber: number, extra: Record<string, unknown> = {}) => ({
    player: { id, name, position, jerseyNumber: String(shirtNumber) },
    shirtNumber,
    jerseyNumber: String(shirtNumber),
    substitute: false,
    ...extra,
  });
  return {
    confirmed: true,
    home: {
      players: [
        p(35769, 'Arild Østbø', 'G', 1),
        p(1031399, 'Henrik Heggheim', 'D', 5),
        p(978815, 'Gianni Stensness', 'D', 6),
        p(958915, 'Jesper Daland', 'D', 27),
        p(149740, 'Kristoffer Haugen', 'D', 28),
        p(326393, 'Henrik Bjørdal', 'M', 16),
        p(1840385, 'Tobias Moi', 'M', 29),
        p(954855, 'Kristoffer Askildsen', 'M', 7),
        p(946393, 'Peter Christiansen', 'F', 20),
        p(844292, 'Erik Botheim', 'F', 22),
        p(163569, 'Zlatko Tripić', 'M', 10, { captain: true }),
        // Reserva (vem depois dos 11 titulares no payload).
        {
          player: { id: 1126541, name: 'Simen Kvia-Egeskog', position: 'M', jerseyNumber: '26' },
          shirtNumber: 26,
          jerseyNumber: '26',
          substitute: true,
        },
        // Lesionados fora do elenco do jogo — o parser antigo os
        // contava como titulares (11 + 2 = 13).
        { ...p(795113, 'Martin Ove Roseth', 'D', 4), type: 'missing', reason: 1, description: 'Knee Injury' },
        { ...p(845378, 'Sondre Flem Bjørshol', 'D', 18), type: 'missing', reason: 1, description: 'Knee Injury' },
      ],
    },
    away: {
      players: [
        p(795024, 'Florian Kastenmeier', 'G', 33),
        p(1388535, 'Givairo Read', 'D', 26),
        p(1384486, 'Thijs Kraaijeveld', 'D', 24),
        p(979146, 'Mika Mármol', 'D', 35),
        p(945404, 'Javi López', 'D', 16),
        p(1121400, 'Luciano Valente', 'M', 10, { captain: true }),
        p(928033, 'Charles Vanhoutte', 'M', 34),
        // "Targhalline" com dois L no Sofascore; a ESPN grafa
        // "Targhaline" (um L) — ver o teste do merge abaixo.
        p(1095731, 'Oussama Targhalline', 'M', 28),
        p(2256582, 'Jerayno Schaken', 'F', 57),
        p(1196903, 'Nacho Ferri', 'F', 19),
        p(826139, 'Reiss Nelson', 'M', 17),
      ],
    },
  };
}

/** Escalações ESPN REAIS como a produção serve em
 * /api/match/espn-401915290/lineups (2026-12-08 21:03 UTC), na ordem
 * de formationPlace. */
const espnLineupsReal = {
  home: {
    formation: '',
    starting: [
      { id: '149479', name: 'Arild Østbø', number: 1, position: 'G' as const, formationPlace: 1, positionAbbr: 'G' },
      { id: '303977', name: 'Henrik Heggheim', number: 5, position: 'D' as const, formationPlace: 2, positionAbbr: 'RB' },
      { id: '173356', name: 'Kristoffer Haugen', number: 28, position: 'D' as const, formationPlace: 3, positionAbbr: 'LB' },
      { id: '392602', name: 'Tobias Moi', number: 29, position: 'M' as const, formationPlace: 4, positionAbbr: 'CM' },
      { id: '286826', name: 'Gianni Stensness', number: 6, position: 'D' as const, formationPlace: 5, positionAbbr: 'CD-R' },
      { id: '300089', name: 'Jesper Daland', number: 27, position: 'D' as const, formationPlace: 6, positionAbbr: 'CD-L' },
      { id: '186172', name: 'Henrik Bjørdal', number: 16, position: 'M' as const, formationPlace: 7, positionAbbr: 'RM' },
      { id: '280963', name: 'Kristoffer Askildsen', number: 7, position: 'M' as const, formationPlace: 8, positionAbbr: 'LM' },
      { id: '239925', name: 'Erik Botheim', number: 22, position: 'A' as const, formationPlace: 9, positionAbbr: 'F' },
      { id: '9167', name: 'Peter Christiansen', number: 20, position: 'A' as const, formationPlace: 10, positionAbbr: 'RF' },
      { id: '164279', name: 'Zlatko Tripic', number: 10, position: 'A' as const, formationPlace: 11, positionAbbr: 'LF' },
    ],
    bench: [
      { id: '377601', name: 'Vetle Auklend', number: 24, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '365392', name: 'Essien Bassey', number: 17, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '420982', name: 'Amin Cosic', number: 19, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '386923', name: 'Niklas Fuglestad', number: 23, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '186071', name: 'Viljar Vevatne', number: 3, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '303105', name: 'Herman Haugen', number: 2, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '162495', name: 'Veton Berisha', number: 14, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '380299', name: 'Jakob Segadal Hansen', number: 33, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '320678', name: 'Simen Kvia-Egeskog', number: 26, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '228294', name: 'Joe Bell', number: 8, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '304956', name: 'Lubomir Belko', number: 30, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '292270', name: 'Romano Postema', number: 11, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
    ],
  },
  away: {
    formation: '',
    starting: [
      { id: '289334', name: 'Florian Kastenmeier', number: 33, position: 'G' as const, formationPlace: 1, positionAbbr: 'G' },
      { id: '337084', name: 'Givairo Read', number: 26, position: 'D' as const, formationPlace: 2, positionAbbr: 'RB' },
      { id: '297354', name: 'Javi López', number: 16, position: 'D' as const, formationPlace: 3, positionAbbr: 'LB' },
      { id: '276260', name: 'Charles Vanhoutte', number: 34, position: 'M' as const, formationPlace: 4, positionAbbr: 'CM' },
      { id: '343202', name: 'Thijs Kraaijeveld', number: 24, position: 'D' as const, formationPlace: 5, positionAbbr: 'CD-R' },
      { id: '332573', name: 'Mika Mármol', number: 35, position: 'D' as const, formationPlace: 6, positionAbbr: 'CD-L' },
      { id: '319296', name: 'Luciano Valente', number: 10, position: 'M' as const, formationPlace: 7, positionAbbr: 'RM' },
      { id: '313354', name: 'Oussama Targhaline', number: 28, position: 'M' as const, formationPlace: 8, positionAbbr: 'LM' },
      { id: '364582', name: 'Nacho Ferri', number: 19, position: 'A' as const, formationPlace: 9, positionAbbr: 'F' },
      { id: '415969', name: 'Jerayno Schaken', number: 57, position: 'A' as const, formationPlace: 10, positionAbbr: 'RF' },
      { id: '227794', name: 'Reiss Nelson', number: 17, position: 'A' as const, formationPlace: 11, positionAbbr: 'LF' },
    ],
    bench: [
      { id: '332362', name: 'Gonçalo Borges', number: 11, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '240911', name: 'Gijs Smal', number: 5, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '218529', name: 'Mats Deijl', number: 20, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '415052', name: 'Shaqueel Van Persie', number: 49, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '276279', name: 'Tsuyoshi Watanabe', number: 4, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '399714', name: 'Tobias van den Elshout', number: 22, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '287461', name: 'Jakub Moder', number: 7, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '277106', name: 'Sem Steijn', number: 14, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '402344', name: 'Gaoussou Diarra', number: 27, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '335870', name: 'Tjark Ernst', number: 1, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '226979', name: 'Liam Bossin', number: 39, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
      { id: '365021', name: 'Gjivai Zechiël', number: 8, position: 'SUB' as const, formationPlace: 0, positionAbbr: 'SUB' },
    ],
  },
};

describe('parseSofaLineups — payload real do jogo encerrado 16939023', () => {
  it('11 titulares por lado, com os ids Sofascore reais, e capitães', () => {
    const parsed = parseSofaLineups(sofaLineupsPayloadReal());
    assert.ok(parsed);
    assert.equal(parsed.home.starting.length, 11);
    assert.equal(parsed.away.starting.length, 11);
    assert.deepEqual(
      parsed.home.starting.map((p) => p.sofaId),
      [35769, 1031399, 978815, 958915, 149740, 326393, 1840385, 954855, 946393, 844292, 163569],
    );
    assert.deepEqual(
      parsed.away.starting.map((p) => p.sofaId),
      [795024, 1388535, 1384486, 979146, 945404, 1121400, 928033, 1095731, 2256582, 1196903, 826139],
    );
    assert.equal(parsed.home.starting.find((p) => p.name === 'Zlatko Tripić')?.captain, true);
    assert.equal(parsed.away.starting.find((p) => p.name === 'Luciano Valente')?.captain, true);
    // O payload real não traz formation nem coach — nada inventado.
    assert.equal(parsed.home.formation, '');
    assert.equal(parsed.home.coach, undefined);
  });

  it('lesionados (`type: missing`) não entram nem como titulares nem no banco', () => {
    const parsed = parseSofaLineups(sofaLineupsPayloadReal());
    assert.ok(parsed);
    const names = [...parsed.home.starting, ...parsed.home.bench].map((p) => p.name);
    assert.equal(names.includes('Martin Ove Roseth'), false);
    assert.equal(names.includes('Sondre Flem Bjørshol'), false);
    assert.equal(parsed.home.bench.length, 1);
    assert.equal(parsed.home.bench[0].name, 'Simen Kvia-Egeskog');
    assert.equal(parsed.home.bench[0].sofaId, 1126541);
  });
});

describe('fotos do Viking no jogo encerrado — enriquecimento com dados REAIS', () => {
  const sofa = parseSofaLineups(sofaLineupsPayloadReal());
  assert.ok(sofa);

  it('merge anexa o sofaId real aos 11 titulares do Viking (nome + camisa)', () => {
    const out = enrichLineupsWithSofaPhotos(espnLineupsReal, sofa);
    assert.deepEqual(
      out.home.starting.map((p) => p.sofaId),
      [35769, 1031399, 149740, 1840385, 978815, 958915, 326393, 954855, 844292, 946393, 163569],
    );
    // Nenhum titular do Viking fica sem sofaId — o 0/11 do navegador
    // não é o merge.
    assert.equal(out.home.starting.filter((p) => p.sofaId === undefined).length, 0);
  });

  it('Feyenoord: 10/11 — Targhaline não casa (grafia diferente nas fontes)', () => {
    // ESPN grafa "Targhaline" (um L), Sofascore "Targhalline" (dois
    // L): o casamento por nome normalizado + número não casa. É
    // limitação conhecida do merge, fora do item 1 (as fotos do
    // Feyenoord vêm da ESPN mesmo) — documentada aqui, não escondida.
    const out = enrichLineupsWithSofaPhotos(espnLineupsReal, sofa);
    assert.deepEqual(
      out.away.starting.map((p) => p.sofaId),
      [795024, 1388535, 945404, 928033, 1384486, 979146, 1121400, undefined, 1196903, 2256582, 826139],
    );
  });

  it('cadeia do Østbø: headshot ESPN (404 real) + foto Sofascore no CDN img', () => {
    const out = enrichLineupsWithSofaPhotos(espnLineupsReal, sofa);
    const urls = playerPhotoUrls(out.home.starting[0]);
    assert.equal(urls.length, 2);
    assert.ok(urls[0].includes('a.espncdn.com/i/headshots/soccer/players/full/149479.png'));
    assert.ok(urls[1].includes('img.sofascore.com/api/v1/player/35769/image'));
  });

  it('cadeia do Daland e do Askildsen: mesma 2ª tentativa, ids reais', () => {
    const out = enrichLineupsWithSofaPhotos(espnLineupsReal, sofa);
    const daland = out.home.starting.find((p) => p.name === 'Jesper Daland');
    assert.ok(daland);
    assert.deepEqual(playerPhotoUrls(daland), [
      'https://a.espncdn.com/i/headshots/soccer/players/full/300089.png',
      'https://img.sofascore.com/api/v1/player/958915/image',
    ]);
    const askildsen = out.home.starting.find((p) => p.name === 'Kristoffer Askildsen');
    assert.ok(askildsen);
    assert.deepEqual(playerPhotoUrls(askildsen), [
      'https://a.espncdn.com/i/headshots/soccer/players/full/280963.png',
      'https://img.sofascore.com/api/v1/player/954855/image',
    ]);
  });

  it('controle Nacho Ferri: headshot ESPN 404 + foto Sofascore EXISTE (1196903)', () => {
    // Ferri é o único do Feyenoord sem headshot ESPN (404) e aparece
    // com iniciais no navegador — mas o Sofascore TEM a foto dele
    // (página de jogador com a imagem). Com o enriquecimento, a
    // cadeia dele tem 2 URLs; as iniciais dele no navegador provam
    // que o caminho Sofascore não entregou lá, não que falte foto.
    const out = enrichLineupsWithSofaPhotos(espnLineupsReal, sofa);
    const ferri = out.away.starting.find((p) => p.name === 'Nacho Ferri');
    assert.ok(ferri);
    assert.equal(ferri.sofaId, 1196903);
    assert.deepEqual(playerPhotoUrls(ferri), [
      'https://a.espncdn.com/i/headshots/soccer/players/full/364582.png',
      'https://img.sofascore.com/api/v1/player/1196903/image',
    ]);
  });

  it('sem lineups Sofascore, o jogador fica só com o headshot ESPN (iniciais se der 404)', () => {
    const out = enrichLineupsWithSofaPhotos(espnLineupsReal, { home: { formation: '', starting: [], bench: [] }, away: { formation: '', starting: [], bench: [] } });
    assert.equal(out.home.starting[0].sofaId, undefined);
    const urls = playerPhotoUrls(out.home.starting[0]);
    assert.equal(urls.length, 1);
    assert.ok(urls[0].includes('a.espncdn.com'));
  });
});

describe('resolveSofascoreEventId — jogo encerrado, payloads reais com isca', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearSofaMapCache();
  });

  /** Mock com os payloads REAIS (crawler 2026-12-08 20:44 UTC): a
   * UCL é a primeira entrada de scheduled-tournaments (id 7) e o
   * Viking x Feyenoord é o primeiro evento do scheduled-events — com
   * um segundo evento REAL no mesmo horário (Villarreal x Sabah FK,
   * id 16938925, mesmo startTimestamp) como isca: o casamento tem que
   * escolher pelos times, não pelo horário. */
  function mockSofaRealWithDecoy() {
    globalThis.fetch = (async (url: string) => {
      if (url.includes('/sport/football/scheduled-tournaments/2026-12-08/page/1')) {
        return {
          ok: true,
          json: async () => ({
            scheduled: [
              { tournament: { name: 'UEFA Champions League' }, uniqueTournament: { id: 7, name: 'UEFA Champions League' } },
              { tournament: { name: 'Serie A' }, uniqueTournament: { id: 23, name: 'Serie A' } },
            ],
            hasNextPage: true,
          }),
        };
      }
      if (url.includes('/unique-tournament/7/scheduled-events/2026-12-08')) {
        return {
          ok: true,
          json: async () => ({
            events: [
              {
                id: 16939023,
                startTimestamp: 1796751900,
                status: { code: 100, type: 'finished', description: 'Ended' },
                homeTeam: { id: 1164, name: 'Viking FK', shortName: 'Viking' },
                awayTeam: { id: 2959, name: 'Feyenoord', shortName: 'Feyenoord' },
                tournament: { id: 138314, name: 'UEFA Champions League' },
                uniqueTournament: { id: 7, name: 'UEFA Champions League' },
                homeScore: { current: 3 },
                awayScore: { current: 2 },
                slug: 'feyenoord-viking-fk',
              },
              {
                id: 16938925,
                startTimestamp: 1796751900,
                status: { code: 100, type: 'finished', description: 'Ended' },
                homeTeam: { id: 2819, name: 'Villarreal', shortName: 'Villarreal' },
                awayTeam: { id: 267828, name: 'Sabah FK', shortName: 'Sabah' },
                tournament: { id: 138314, name: 'UEFA Champions League' },
                uniqueTournament: { id: 7, name: 'UEFA Champions League' },
                homeScore: { current: 4 },
                awayScore: { current: 2 },
                slug: 'sabah-fk-villarreal',
              },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({ events: [] }) };
    }) as unknown as typeof fetch;
  }

  it('encerrado resolve 16939023 e ignora a isca do mesmo horário', async () => {
    mockSofaRealWithDecoy();
    const match = { ...vikingFeyenoord(), status: 'finished' as const, statusText: 'Encerrado', minute: 'FIM' };
    const id = await resolveSofascoreEventId(match);
    assert.equal(id, 16939023);
  });
});

/* ------------------------------------------------------------------ */
/* Rodada 3, item 3 — conflito de atribuição dos gols do Viking 3x2  */
/* ------------------------------------------------------------------ */

/**
 * Listas REAIS do jogo Viking FK 3x2 Feyenoord (espn-401915290 /
 * Sofascore 16939023), medidas 2026-12-08:
 * - ESPN final: /api/match/espn-401915290/incidents (produção) e
 *   fixture server/fixtures/espn-incidents-401915290-final.json.
 * - Sofascore "rodada 2": a atribuição exibida na verificação da
 *   rodada 2 (relato do coordenador) — minutos, lados e placar
 *   corrido são os do jogo (indisputados); só os NOMES divergem.
 * - Sofascore fresco: /event/16939023/incidents (crawler, 21:00
 *   UTC) e fixture server/fixtures/sofascore-incidents-16939023.json
 *   — hoje o Sofascore concorda com a ESPN nos 5 gols; Heggheim e
 *   Slory nem aparecem no payload. A lista da rodada 2 não se
 *   reproduz em nenhuma das duas fontes com dado fresco.
 * Terceira fonte (Flashscore, USA Today, PitchLab, Sportradar):
 * Askildsen 13', Christiansen 19', Read 25', Stensness 77',
 * Valente 87' — a lista ESPN vence.
 */
const loadFixture = (name: string): unknown =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../../server/fixtures/${name}`, import.meta.url)), 'utf8')) as unknown;

/** Os 5 gols ESPN finais (fixture espn-incidents-401915290-final.json). */
function espnGoalsViking(): Incident[] {
  return [
    { id: 'espn-detail-0-738', type: 'goal', time: 13, isHome: true, player: { name: 'Kristoffer Askildsen' } },
    { id: 'espn-detail-1-1128', type: 'goal', time: 19, isHome: true, player: { name: 'Peter Christiansen' } },
    { id: 'espn-detail-2-1467', type: 'goal', time: 25, isHome: false, player: { name: 'Givairo Read' } },
    { id: 'espn-detail-3-4614', type: 'goal', time: 77, isHome: true, player: { name: 'Gianni Stensness' } },
    { id: 'espn-detail-4-5219', type: 'goal', time: 87, isHome: false, player: { name: 'Luciano Valente' } },
  ];
}

/** Os 5 gols Sofascore COMO EXIBIDOS na rodada 2 (outra atribuição
 * para os mesmos 5 minutos/lados/placar corrido). */
function sofaGoalsRodada2(): Incident[] {
  return [
    { id: 1, type: 'goal', time: 13, isHome: true, player: { name: 'Peter Christiansen' }, homeScore: 1, awayScore: 0 },
    { id: 2, type: 'goal', time: 19, isHome: true, player: { name: 'Heggheim' }, homeScore: 2, awayScore: 0 },
    { id: 3, type: 'goal', time: 25, isHome: false, player: { name: 'Peter Christiansen' }, homeScore: 2, awayScore: 1 },
    { id: 4, type: 'goal', time: 77, isHome: true, player: { name: 'Slory' }, homeScore: 3, awayScore: 1 },
    { id: 5, type: 'goal', time: 87, isHome: false, player: { name: 'Peter Christiansen' }, homeScore: 3, awayScore: 2 },
  ];
}

/** Os 5 gols Sofascore FRESCOS (fixture sofascore-incidents-16939023.json,
 * parseados) — hoje concordam com a ESPN. */
function sofaGoalsFrescos(): Incident[] {
  return parseSofaIncidents(loadFixture('sofascore-incidents-16939023.json')).filter((i) => i.type === 'goal');
}

const goalScorers = (list: Incident[]): string[] =>
  [...list].filter((i) => i.type === 'goal').sort((a, b) => a.time - b.time).map((i) => `${i.player?.name} ${i.time}'`);

describe('mergeIncidents — conflito real Viking 3x2 (Rodada 3, item 3)', () => {
  it('o conflito real: 5 gols ESPN + 5 gols Sofascore com outra atribuição viram 5 gols, com a atribuição ESPN', () => {
    const merged = mergeIncidents(espnGoalsViking(), sofaGoalsRodada2(), { home: 3, away: 2 });
    assert.deepEqual(goalScorers(merged), [
      "Kristoffer Askildsen 13'",
      "Peter Christiansen 19'",
      "Givairo Read 25'",
      "Gianni Stensness 77'",
      'Luciano Valente 87\'',
    ]);
    // Nenhum nome da lista conflitante sobrevive.
    assert.equal(merged.some((i) => i.player?.name === 'Heggheim' || i.player?.name === 'Slory'), false);
    // O duplicado Sofascore enriquece o gol mantido: placar corrido.
    const first = merged.find((i) => i.type === 'goal' && i.time === 13);
    assert.equal(first?.homeScore, 1);
    assert.equal(first?.awayScore, 0);
  });

  it('o mesmo conflito sem finalScore também não duplica (o minuto+lado já resolve)', () => {
    const merged = mergeIncidents(espnGoalsViking(), sofaGoalsRodada2());
    assert.equal(merged.filter((i) => i.type === 'goal').length, 5);
    assert.deepEqual(goalScorers(merged)[0], "Kristoffer Askildsen 13'");
  });

  it('com o Sofascore fresco (que concorda com a ESPN), o merge também dá 5 gols', () => {
    const merged = mergeIncidents(espnGoalsViking(), sofaGoalsFrescos(), { home: 3, away: 2 });
    assert.equal(merged.filter((i) => i.type === 'goal').length, 5);
    // A assistência do duplicado Sofascore é copiada para o gol ESPN.
    const second = merged.find((i) => i.type === 'goal' && i.time === 19);
    assert.equal(second?.assist1?.name, 'Henrik Bjørdal');
    const fourth = merged.find((i) => i.type === 'goal' && i.time === 77);
    assert.equal(fourth?.assist1?.name, 'Zlatko Tripić');
  });

  it('gol só do Sofascore num minuto novo entra (a ESPN perdeu um gol)', () => {
    const espn4 = espnGoalsViking().slice(0, 4);
    const merged = mergeIncidents(espn4, sofaGoalsFrescos(), { home: 3, away: 2 });
    assert.equal(merged.filter((i) => i.type === 'goal').length, 5);
    assert.deepEqual(goalScorers(merged)[4], "Luciano Valente 87'");
  });

  it('dois gols REAIS no mesmo minuto sobrevivem quando o placar corrido difere', () => {
    const espn = [{ id: 'e1', type: 'goal' as const, time: 13, isHome: true, player: { name: 'Kristoffer Askildsen' } }];
    const sofa = [
      { id: 1, type: 'goal' as const, time: 13, isHome: true, player: { name: 'Kristoffer Askildsen' }, homeScore: 1, awayScore: 0 },
      { id: 2, type: 'goal' as const, time: 13, isHome: true, player: { name: 'Peter Christiansen' }, homeScore: 2, awayScore: 0 },
    ];
    const merged = mergeIncidents(espn, sofa, { home: 3, away: 2 });
    const at13 = merged.filter((i) => i.type === 'goal' && i.time === 13);
    assert.equal(at13.length, 2);
    assert.deepEqual(at13.map((i) => i.player?.name), ['Kristoffer Askildsen', 'Peter Christiansen']);
  });

  it('trava do placar final: excedente Sofascore cai, e a ESPN nunca cai', () => {
    const extra: Incident = { id: 99, type: 'goal', time: 55, isHome: true, player: { name: 'Gol Extra' }, homeScore: 4, awayScore: 1 };
    const withCap = mergeIncidents(espnGoalsViking(), [...sofaGoalsFrescos(), extra], { home: 3, away: 2 });
    assert.equal(withCap.filter((i) => i.type === 'goal').length, 5);
    assert.equal(withCap.some((i) => i.player?.name === 'Gol Extra'), false);
    // Sem finalScore (jogo ao vivo) a trava não existe: o gol entra.
    const live = mergeIncidents(espnGoalsViking(), [...sofaGoalsFrescos(), extra]);
    assert.equal(live.filter((i) => i.type === 'goal').length, 6);
  });

  it('cartões do Sofascore continuam entrando (só os gols reconciliam)', () => {
    const cards: Incident[] = [
      { id: 1, type: 'yellowCard', time: 61, isHome: false, player: { name: 'Charles Vanhoutte' } },
      { id: 2, type: 'yellowCard', time: 75, isHome: true, player: { name: 'Gianni Stensness' } },
      { id: 3, type: 'yellowCard', time: 80, isHome: false, player: { name: 'Oussama Targhalline' } },
      { id: 4, type: 'yellowCard', time: 89, isHome: false, player: { name: 'Luciano Valente' } },
    ];
    const merged = mergeIncidents(espnGoalsViking(), cards, { home: 3, away: 2 });
    assert.equal(merged.filter((i) => i.type === 'goal').length, 5);
    assert.equal(merged.filter((i) => i.type === 'yellowCard').length, 4);
  });

  it('substituição não duplica quando as fontes escrevem o nome diferente (acento, nome do meio, caixa)', () => {
    // Achado do fixture real: sem normalizar, o merge devolvia 12
    // subs num jogo de 9 — "Zlatko Tripic" x "Tripić", "Herman
    // Haugen" x "Herman Johan Haugen", "Van Persie" x "van Persie".
    const espn: Incident[] = [
      { id: 's1', type: 'substitution', time: 90, addedTime: 3, isHome: true, playerIn: { name: 'Viljar Vevatne' }, playerOut: { name: 'Zlatko Tripic' } },
      { id: 's2', type: 'substitution', time: 90, addedTime: 3, isHome: true, playerIn: { name: 'Herman Haugen' }, playerOut: { name: 'Peter Christiansen' } },
      { id: 's3', type: 'substitution', time: 79, isHome: false, playerIn: { name: 'Shaqueel Van Persie' }, playerOut: { name: 'Nacho Ferri' } },
    ];
    const sofa: Incident[] = [
      { id: 1, type: 'substitution', time: 90, addedTime: 3, isHome: true, playerIn: { name: 'Viljar Vevatne' }, playerOut: { name: 'Zlatko Tripić' } },
      { id: 2, type: 'substitution', time: 90, addedTime: 3, isHome: true, playerIn: { name: 'Herman Johan Haugen' }, playerOut: { name: 'Peter Christiansen' } },
      { id: 3, type: 'substitution', time: 79, isHome: false, playerIn: { name: 'Shaqueel van Persie' }, playerOut: { name: 'Nacho Ferri' } },
    ];
    const merged = mergeIncidents(espn, sofa);
    assert.equal(merged.filter((i) => i.type === 'substitution').length, 3);
  });

  it('sem gols ESPN, os gols Sofascore valem inteiros (fallback quando a vencedora não responde)', () => {
    const merged = mergeIncidents([], sofaGoalsRodada2(), { home: 3, away: 2 });
    assert.deepEqual(goalScorers(merged), [
      "Peter Christiansen 13'",
      "Heggheim 19'",
      "Peter Christiansen 25'",
      "Slory 77'",
      "Peter Christiansen 87'",
    ]);
  });
});

describe('fixtures reais Sofascore 16939023 (Rodada 3, item 3)', () => {
  it('parseSofaIncidents no fixture: os 5 gols são os da ESPN (o Sofascore fresco concorda)', () => {
    const parsed = parseSofaIncidents(loadFixture('sofascore-incidents-16939023.json'));
    assert.equal(parsed.length, 23);
    assert.deepEqual(goalScorers(parsed), [
      "Kristoffer Askildsen 13'",
      "Peter Christiansen 19'",
      "Givairo Read 25'",
      "Gianni Stensness 77'",
      'Luciano Valente 87\'',
    ]);
    assert.equal(parsed.filter((i) => i.type === 'yellowCard').length, 4);
    // O varDecision do Diarra (90'+6) nunca é gol.
    assert.equal(parsed.some((i) => i.type === 'goal' && i.player?.name === 'Gaoussou Diarra'), false);
  });

  it('parseSofaStatistics no fixture: posse 42/58, chutes 22/21, bigChances 5/4', () => {
    const parsed = parseSofaStatistics(loadFixture('sofascore-statistics-16939023.json'));
    assert.ok(parsed?.flat);
    assert.equal(parsed.groups.length, 7);
    assert.deepEqual(parsed.flat.possession, [42, 58]);
    assert.deepEqual(parsed.flat.shotsTotal, [22, 21]);
    assert.deepEqual(parsed.flat.shotsOnTarget, [8, 6]);
    assert.deepEqual(parsed.flat.bigChances, [5, 4]);
  });

  it('merge do fixture Sofascore com os incidents ESPN finais: 5 gols, atribuição ESPN, cartões incluídos', () => {
    const espn = loadFixture('espn-incidents-401915290-final.json') as Incident[];
    assert.equal(espn.length, 14);
    const sofa = parseSofaIncidents(loadFixture('sofascore-incidents-16939023.json'));
    const merged = mergeIncidents(espn, sofa, { home: 3, away: 2 });
    assert.deepEqual(goalScorers(merged), [
      "Kristoffer Askildsen 13'",
      "Peter Christiansen 19'",
      "Givairo Read 25'",
      "Gianni Stensness 77'",
      'Luciano Valente 87\'',
    ]);
    assert.equal(merged.filter((i) => i.type === 'yellowCard').length, 4);
    assert.equal(merged.filter((i) => i.type === 'substitution').length, 9);
    // 14 ESPN + 4 cartões + FT/HT/varDecision (os injuryTime caem
    // como duplicatas dos marcadores de período no mesmo minuto).
    assert.equal(merged.length, 21);
  });
});

/** Stats ESPN finais do jogo (fixture espn-statistics-401915290-final.json):
 * posse 42,3/57,7, chutes 22x21 — a lista da rodada 1. */
function espnFinalStats(): MatchStats {
  return {
    possession: [42.3, 57.7],
    shotsTotal: [22, 21],
    shotsOnTarget: [8, 6],
    corners: [4, 5],
    fouls: [15, 14],
    yellowCards: [1, 3],
    redCards: [0, 0],
    passes: [395, 538],
    passAccuracy: [80, 90],
  };
}

describe('resolveMatchStats — uma fonte por jogo (Rodada 3, item 3)', () => {
  it('conflito da rodada 2: o conjunto Sofascore (posse 54/46, chutes 13x17) vale POR INTEIRO, sem nada da ESPN', () => {
    // Posse/chutes são os valores da rodada 2 conforme o relato; os
    // demais campos são do payload Sofascore real de 2026-12-08
    // 21:01 UTC — o que o teste prova é a atomicidade, não os valores.
    // (passAccuracy [327, 473] é o quirk conhecido do parser: no
    // payload final, "Accurate passes" vem como contagem, não % —
    // defeito separado, fora deste item.)
    const sofaFlat: MatchStats = {
      possession: [54, 46],
      shotsTotal: [13, 17],
      shotsOnTarget: [8, 6],
      corners: [4, 5],
      fouls: [15, 14],
      yellowCards: [1, 3],
      redCards: [0, 0],
      passes: [395, 538],
      passAccuracy: [327, 473],
      bigChances: [5, 4],
    };
    const sofaGroups = [
      {
        groupName: 'Match overview',
        items: [
          { name: 'Ball possession', home: 54, away: 46 },
          { name: 'Total shots', home: 13, away: 17 },
        ],
      },
    ];
    const out = resolveMatchStats({ stats: sofaFlat, groups: sofaGroups }, espnFinalStats());
    assert.equal(out.source, 'Sofascore');
    assert.deepEqual(out.stats?.possession, [54, 46]);
    assert.deepEqual(out.stats?.shotsTotal, [13, 17]);
    assert.equal(out.groups.length, 1);
    assert.deepEqual(out.groups[0].items[0], { name: 'Ball possession', home: 54, away: 46 });
  });

  it('Sofascore com flat mas sem grupos NÃO vence: a ESPN vale por inteiro (o código antigo misturava)', () => {
    const sofaFlat: MatchStats = {
      possession: [54, 46],
      shotsTotal: [13, 17],
      shotsOnTarget: [8, 6],
      corners: [4, 5],
      fouls: [15, 14],
      yellowCards: [1, 3],
      redCards: [0, 0],
      passes: [395, 538],
      passAccuracy: [327, 473],
      bigChances: [5, 4],
    };
    const out = resolveMatchStats({ stats: sofaFlat, groups: [] }, espnFinalStats());
    assert.equal(out.source, 'ESPN');
    assert.deepEqual(out.stats?.possession, [42.3, 57.7]);
    assert.deepEqual(out.stats?.shotsTotal, [22, 21]);
    assert.deepEqual(out.groups.map((g) => g.groupName), ['Match overview', 'Shots', 'Attack', 'Passes', 'Defending']);
    assert.equal(out.groups[0].items.some((i) => i.name === 'Big chances'), false);
  });

  it('sem Sofascore, a ESPN vale por inteiro', () => {
    const out = resolveMatchStats({ stats: null, groups: [] }, espnFinalStats());
    assert.equal(out.source, 'ESPN');
    assert.deepEqual(out.stats, espnFinalStats());
    assert.equal(out.groups.length, 5);
  });

  it('sem dado nas duas, null — a seção mostra "indisponível", nunca 0 inventado', () => {
    assert.deepEqual(resolveMatchStats({ stats: null, groups: [] }, null), { stats: null, groups: [], source: null });
  });

  it('com o dado fresco (as fontes concordam), o Sofascore vence com o par completo, incluindo bigChances', () => {
    const parsed = parseSofaStatistics(loadFixture('sofascore-statistics-16939023.json'));
    assert.ok(parsed?.flat);
    const out = resolveMatchStats({ stats: parsed.flat, groups: parsed.groups }, espnFinalStats());
    assert.equal(out.source, 'Sofascore');
    assert.deepEqual(out.stats?.possession, [42, 58]);
    assert.deepEqual(out.stats?.shotsTotal, [22, 21]);
    assert.deepEqual(out.stats?.bigChances, [5, 4]);
    assert.equal(out.groups.length, 7);
  });
});
