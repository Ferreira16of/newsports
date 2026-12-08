// Testes de guarda das contagens (item 4): mesma entrada → mesma
// contagem em todos os consumidores; sem teto inventado; sem duplicar
// o mesmo jogo que veio de duas fontes com ids diferentes.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Match } from '../types.js';
import { dayCounts, liveCount, matchIdentity, mergeMatches, normalizeTeamName } from './counts.js';

function match(
  id: string,
  status: Match['status'],
  home = 'Time A',
  away = 'Time B',
  startTimestamp = 1796749200,
): Match {
  return {
    id,
    externalId: id,
    tournament: { id: '1', name: 'Futebol' },
    status,
    statusText: status,
    startTimestamp,
    homeTeam: { id: '1', name: home },
    awayTeam: { id: '2', name: away },
    homeScore: { current: 0 },
    awayScore: { current: 0 },
    incidents: [],
  };
}

describe('mergeMatches — o mesmo jogo em duas fontes conta uma vez', () => {
  it('ESPN (espn-401915290) + Sofascore (16939023) do mesmo jogo = 1 jogo', () => {
    const espn = match('espn-401915290', 'notstarted', 'Viking FK', 'Feyenoord');
    const sofa = match('16939023', 'inprogress', 'Viking FK', 'Feyenoord');
    const merged = mergeMatches([espn], [sofa]);
    assert.equal(merged.length, 1);
    // A versão ao vivo vence: o jogo conta como ao vivo, não como agendado.
    assert.equal(merged[0].status, 'inprogress');
    assert.equal(liveCount(merged), 1);
  });

  it('mesmo id nas duas listas não duplica', () => {
    const merged = mergeMatches([match('1', 'inprogress')], [match('1', 'inprogress')]);
    assert.equal(merged.length, 1);
  });

  it('jogos diferentes (times ou horário diferentes) não se fundem', () => {
    const merged = mergeMatches(
      [match('espn-1', 'notstarted', 'Time A', 'Time B', 1796749200)],
      [match('2', 'notstarted', 'Time A', 'Time B', 1796752800)],
    );
    assert.equal(merged.length, 2);
  });

  it('nome com acento/caixa igual ao sem acento é o mesmo time', () => {
    assert.equal(normalizeTeamName('São Paulo'), normalizeTeamName('SAO PAULO'));
    assert.equal(matchIdentity(match('a', 'notstarted', 'São Paulo', 'Palmeiras')), matchIdentity(match('b', 'notstarted', 'Sao Paulo', 'Palmeiras')));
  });

  it('a versão agendada não apaga a versão ao vivo que já estava lá', () => {
    const merged = mergeMatches([match('16939023', 'inprogress')], [match('espn-401915290', 'notstarted')]);
    assert.equal(merged.length, 1);
    assert.equal(merged[0].status, 'inprogress');
  });
});

describe('dayCounts — mesma entrada, mesma contagem em todos os consumidores', () => {
  const day = [
    match('1', 'inprogress'),
    match('2', '2nd_half'),
    match('3', 'finished'),
    match('4', 'notstarted'),
    match('5', 'scheduled'),
  ];
  it('conta ao vivo/encerrados/agendados/total sem teto', () => {
    const c = dayCounts(day);
    assert.deepEqual(c, { live: 2, finished: 1, scheduled: 2, total: 5 });
    assert.equal(liveCount(day), 2);
  });

  it('100+ jogos não são cortados: 173 jogos contam 173', () => {
    const many = Array.from({ length: 173 }, (_, i) => match(`m${i}`, 'notstarted', `Time ${i}`, `Fora ${i}`));
    assert.equal(dayCounts(many).total, 173);
    assert.equal(mergeMatches(many).length, 173);
  });

  it('a contagem do hub (calendário + ao vivo mesclados) é a mesma da sidebar (ao vivo mesclado)', () => {
    const calendar = [match('espn-1', 'notstarted', 'Time A', 'Time B'), match('espn-2', 'finished', 'Time C', 'Time D')];
    const live = [match('99', 'inprogress', 'Time A', 'Time B')];
    const merged = mergeMatches(calendar, live);
    // Time A x Time B aparece nas duas listas: total 2, não 3; ao vivo 1, não 0.
    assert.equal(dayCounts(merged).total, 2);
    assert.equal(liveCount(merged), 1);
  });
});
