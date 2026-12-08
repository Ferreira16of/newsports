// New Sports — testes do mapeamento do calendário (data → jogos).
// Fixture FIEL à resposta real de GET /api/calendar?date=2026-12-08,
// capturada em 2026-12-08 (array direto de Match, 57 jogos; abaixo um
// recorte de 3 + 1 jogo de 2026-12-09). Nenhum placar foi inventado:
// os valores são os que a API devolveu. O campo `incidents` foi
// podado para [] no recorte (não afeta o mapeamento data → jogos).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Match } from '../types.js';
import { asArray } from './api.js';
import { buildCalendarMap, mergeCalendarMap, type CalendarDayResult } from './calendar.js';
import { isFinished, isLive, isScheduled } from './format.js';

// Recorte real de 2026-12-08.
const vikingXFeyenoord: Match = {
  id: 'espn-401915290',
  externalId: 'espn-401915290',
  tournament: { id: '775', name: 'Futebol' },
  status: 'notstarted',
  statusText: 'Scheduled',
  startTimestamp: 1796751900,
  homeTeam: { id: '510', name: 'Viking FK', shortName: 'VFK', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/510.png' },
  awayTeam: { id: '142', name: 'Feyenoord Rotterdam', shortName: 'FEY', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/142.png' },
  homeScore: { current: 0 },
  awayScore: { current: 0 },
  incidents: [],
  venue: 'Viking Stadion, Stavanger',
};

const athleticXAlaves: Match = {
  id: 'espn-401882444',
  externalId: 'espn-401882444',
  tournament: { id: '20956', name: 'Futebol' },
  status: 'finished',
  statusText: 'Encerrado',
  startTimestamp: 1796727600,
  minute: 'FIM',
  homeTeam: { id: '21372', name: 'Athletic Club', shortName: 'ATH', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/21372.png' },
  awayTeam: { id: '21378', name: 'Alavés', shortName: 'ALA', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/21378.png' },
  homeScore: { current: 2 },
  awayScore: { current: 2 },
  incidents: [],
};

const barcelonaXEspanyol: Match = {
  id: 'espn-401882440',
  externalId: 'espn-401882440',
  tournament: { id: '20956', name: 'Futebol' },
  status: 'inprogress',
  statusText: "18'",
  startTimestamp: 1796749200,
  minute: "18'",
  homeTeam: { id: '21372', name: 'Barcelona', shortName: 'BAR' },
  awayTeam: { id: '21378', name: 'Espanyol', shortName: 'ESP' },
  homeScore: { current: 1 },
  awayScore: { current: 0 },
  incidents: [],
};

// Recorte real de 2026-12-09 (primeiro jogo da resposta).
const betisXComo: Match = {
  id: 'espn-401915283',
  externalId: 'espn-401915283',
  tournament: { id: '775', name: 'Futebol' },
  status: 'notstarted',
  statusText: 'Scheduled',
  startTimestamp: 1796838300,
  homeTeam: { id: '244', name: 'Real Betis', shortName: 'BET', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/244.png' },
  awayTeam: { id: '2572', name: 'Como', shortName: 'COMO', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/2572.png' },
  homeScore: { current: 0 },
  awayScore: { current: 0 },
  incidents: [],
};

describe('asArray — resposta do calendário (array direto)', () => {
  it('devolve o array direto da API sem embrulhar nem esvaziar', () => {
    const raw = [vikingXFeyenoord, athleticXAlaves, barcelonaXEspanyol];
    const list = asArray<Match>(raw);
    assert.equal(list.length, 3);
    assert.equal(list[0].homeTeam.name, 'Viking FK');
  });

  it('devolve [] para corpo de erro (ex.: { error }) em vez de inventar jogos', () => {
    assert.deepEqual(asArray<Match>({ error: 'Calendário indisponível.' }), []);
  });
});

describe('buildCalendarMap — data → jogos (bug do calendário vazio)', () => {
  const results: CalendarDayResult[] = [
    { date: '2026-12-08', matches: [vikingXFeyenoord, athleticXAlaves, barcelonaXEspanyol] },
    { date: '2026-12-09', matches: [betisXComo] },
  ];

  it('mapeia cada data pedida para exatamente os jogos que a API devolveu', () => {
    const map = buildCalendarMap(results);
    assert.equal(map['2026-12-08'].length, 3);
    assert.equal(map['2026-12-09'].length, 1);
    assert.equal(map['2026-12-08'][0].homeTeam.name, 'Viking FK');
    assert.equal(map['2026-12-09'][0].homeTeam.name, 'Real Betis');
  });

  it('não perde jogos agendados: Viking x Feyenoord (notstarted) conta no dia', () => {
    const map = buildCalendarMap(results);
    const day = map['2026-12-08'];
    assert.equal(day.filter(isScheduled).length, 1);
    assert.equal(day.filter(isLive).length, 1);
    assert.equal(day.filter(isFinished).length, 1);
    assert.equal(day.length, 3);
  });

  it('dia sem resultados mapeia para [] (nunca undefined)', () => {
    const map = buildCalendarMap([{ date: '2026-12-10', matches: [] }]);
    assert.deepEqual(map['2026-12-10'], []);
  });
});

describe('mergeCalendarMap — refetch não apaga dias que falharam', () => {
  it('mantém os jogos antigos do dia que falhou e atualiza o dia que carregou', () => {
    const prev = buildCalendarMap([
      { date: '2026-12-08', matches: [vikingXFeyenoord, athleticXAlaves] },
      { date: '2026-12-09', matches: [betisXComo] },
    ]);
    const next = mergeCalendarMap(prev, [
      { date: '2026-12-08', matches: [vikingXFeyenoord], ok: true },
      { date: '2026-12-09', matches: [], ok: false },
    ]);
    assert.equal(next['2026-12-08'].length, 1);
    assert.equal(next['2026-12-09'].length, 1);
    assert.equal(next['2026-12-09'][0].homeTeam.name, 'Real Betis');
  });

  it('dia que falhou sem dado anterior vira [] (não quebra o render)', () => {
    const next = mergeCalendarMap({}, [{ date: '2026-12-08', matches: [], ok: false }]);
    assert.deepEqual(next['2026-12-08'], []);
  });

  it('lista vazia da API num dia que carregou é dado real: substitui a anterior', () => {
    const prev = buildCalendarMap([{ date: '2026-12-08', matches: [vikingXFeyenoord] }]);
    const next = mergeCalendarMap(prev, [{ date: '2026-12-08', matches: [], ok: true }]);
    assert.deepEqual(next['2026-12-08'], []);
  });
});
