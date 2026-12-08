// New Sports — testes da fonte única de ao vivo.
// Cobre o bug "hub lista 5 jogos, sidebar diz nenhum": o refresh do
// App (que alimenta sidebar/rail/tab bar) zerava a lista em qualquer
// erro, enquanto a view mantinha a última lista boa. Com applyLiveRefresh
// as duas passam a concordar por construção: erro mantém o último dado.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Match } from '../types.js';
import { applyLiveRefresh } from './live.js';

function match(id: string, status: Match['status'], home = 'Time A', away = 'Time B'): Match {
  return {
    id,
    externalId: id,
    tournament: { id: '1', name: 'Futebol' },
    status,
    statusText: status,
    startTimestamp: 1796749200,
    homeTeam: { id: '1', name: home },
    awayTeam: { id: '2', name: away },
    homeScore: { current: 0 },
    awayScore: { current: 0 },
    incidents: [],
  };
}

describe('applyLiveRefresh — uma única fonte de verdade', () => {
  const live5 = [
    match('1', 'inprogress'),
    match('2', '1st_half'),
    match('3', '2nd_half'),
    match('4', 'halftime'),
    match('5', 'inprogress'),
  ];

  it('sucesso substitui a lista anterior pelos jogos ao vivo novos', () => {
    const { live, failed } = applyLiveRefresh([match('0', 'inprogress')], { ok: true, data: live5 });
    assert.equal(failed, false);
    assert.equal(live.length, 5);
  });

  it('falha mantém a última lista boa (sidebar e hub continuam com 5)', () => {
    const { live, failed } = applyLiveRefresh(live5, { ok: false });
    assert.equal(failed, true);
    assert.equal(live.length, 5);
    assert.deepEqual(
      live.map((m) => m.id),
      ['1', '2', '3', '4', '5'],
    );
  });

  it('falha com lista anterior vazia continua vazia (sem inventar jogos)', () => {
    const { live, failed } = applyLiveRefresh([], { ok: false });
    assert.equal(failed, true);
    assert.deepEqual(live, []);
  });

  it('sucesso filtra fora jogos que não estão ao vivo (agendado/finalizado)', () => {
    const mixed = [...live5, match('6', 'notstarted'), match('7', 'finished')];
    const { live } = applyLiveRefresh([], { ok: true, data: mixed });
    assert.equal(live.length, 5);
  });

  it('sucesso com lista vazia é dado real: zera a lista (nenhum jogo ao vivo)', () => {
    const { live, failed } = applyLiveRefresh(live5, { ok: true, data: [] });
    assert.equal(failed, false);
    assert.deepEqual(live, []);
  });
});
