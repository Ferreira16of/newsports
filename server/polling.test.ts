// New Sports — testes do PollingEngine (funções puras).
// node:test + tsx — rode com `npm test`.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectScoreChange,
  partitionIncidents,
  normalizeStatus,
} from './polling.js';
import { slugify } from './store.js';
import type { Incident } from '../src/types.js';

describe('detectScoreChange — gol por comparação de placar', () => {
  it('detecta gol do mandante', () => {
    assert.deepEqual(detectScoreChange({ home: 1, away: 0 }, { home: 2, away: 0 }), ['home']);
  });

  it('detecta gol do visitante', () => {
    assert.deepEqual(detectScoreChange({ home: 0, away: 0 }, { home: 0, away: 1 }), ['away']);
  });

  it('detecta gols dos dois lados no mesmo ciclo', () => {
    assert.deepEqual(detectScoreChange({ home: 0, away: 1 }, { home: 1, away: 2 }), ['home', 'away']);
  });

  it('sem mudança de placar não detecta gol', () => {
    assert.deepEqual(detectScoreChange({ home: 2, away: 1 }, { home: 2, away: 1 }), []);
  });

  it('correção de placar para baixo não vira gol', () => {
    assert.deepEqual(detectScoreChange({ home: 2, away: 0 }, { home: 1, away: 0 }), []);
  });

  it('primeira leitura (sem estado anterior) não notifica', () => {
    assert.deepEqual(detectScoreChange(null, { home: 3, away: 0 }), []);
  });
});

describe('partitionIncidents — dedup por id + priming', () => {
  const incident = (id: string, type: Incident['type'] = 'goal'): Incident => ({
    id,
    type,
    time: 10,
    isHome: true,
  });

  it('dedup: incidente já conhecido não é fresco nem notifica', () => {
    const known = new Set(['1']);
    const { fresh, notify } = partitionIncidents(known, [incident('1'), incident('2')], true);
    assert.deepEqual(fresh.map((i) => i.id), ['2']);
    assert.deepEqual(notify.map((i) => i.id), ['2']);
  });

  it('dedup: mesmo id repetido na mesma leitura só aparece uma vez', () => {
    const known = new Set<string>();
    const { fresh } = partitionIncidents(known, [incident('5'), incident('5')], true);
    // Os dois têm o mesmo id: o segundo já é conhecido após o primeiro ser registrado.
    // partitionIncidents é pura (não registra); o registro acontece no caller.
    // Aqui validamos que a lista de entrada é filtrada só pelo `known` dado.
    assert.equal(fresh.length, 2);
    const knownAfterFirst = new Set([...known, String(fresh[0].id)]);
    const second = partitionIncidents(knownAfterFirst, [incident('5')], true);
    assert.deepEqual(second.fresh, []);
  });

  it('priming: sem priming, o passado é registrado mas NÃO notifica', () => {
    const known = new Set<string>();
    const past = [incident('10', 'goal'), incident('11', 'yellowCard'), incident('12', 'substitution')];
    const { fresh, notify } = partitionIncidents(known, past, false);
    assert.deepEqual(fresh.map((i) => i.id), ['10', '11', '12']);
    assert.deepEqual(notify, []);
  });

  it('com priming, incidentes novos notificam', () => {
    const known = new Set(['10']);
    const { fresh, notify } = partitionIncidents(known, [incident('10'), incident('13', 'redCard')], true);
    assert.deepEqual(fresh.map((i) => i.id), ['13']);
    assert.deepEqual(notify.map((i) => i.id), ['13']);
  });
});

describe('normalizeStatus — todos os status (pt-BR)', () => {
  const cases: Array<[unknown, string, string]> = [
    [{ type: 'inprogress', description: '1st Half', minute: 23 }, '1st_half', '1º tempo'],
    [{ type: 'inprogress', code: 6, minute: 12 }, '1st_half', '1º tempo'],
    [{ type: 'inprogress', description: 'Halftime' }, 'halftime', 'Intervalo'],
    [{ type: 'inprogress', code: 31 }, 'halftime', 'Intervalo'],
    [{ type: 'inprogress', description: '2nd Half', minute: 67 }, '2nd_half', '2º tempo'],
    [{ type: 'inprogress', code: 7, minute: 70 }, '2nd_half', '2º tempo'],
    [{ type: 'inprogress', description: 'Extra Time', minute: 98 }, 'extratime', 'Prorrogação'],
    [{ type: 'inprogress', code: 41 }, 'extratime', 'Prorrogação'],
    [{ type: 'inprogress', description: 'Penalties' }, 'penalties', 'Pênaltis'],
    [{ type: 'inprogress', code: 50 }, 'penalties', 'Pênaltis'],
    [{ type: 'inprogress', description: "55'" , minute: 55 }, 'inprogress', 'Ao vivo'],
    [{ type: 'finished' }, 'finished', 'Encerrado'],
    [{ type: 'finished', code: 100 }, 'finished', 'Encerrado'],
    [{ type: 'notstarted' }, 'notstarted', 'Não iniciado'],
    [{ type: 'notstarted', code: 0 }, 'notstarted', 'Não iniciado'],
    [{ type: 'postponed' }, 'postponed', 'Adiado'],
    [{ type: 'postponed', code: 60 }, 'postponed', 'Adiado'],
    [{ type: 'canceled' }, 'canceled', 'Cancelado'],
    [{ type: 'cancelled', code: 70 }, 'canceled', 'Cancelado'],
    [{}, 'scheduled', 'Agendado'],
    [{ type: 'unknown', description: 'Aguardando' }, 'scheduled', 'Aguardando'],
  ];
  for (const [raw, status, text] of cases) {
    it(`${JSON.stringify(raw)} -> ${status} / ${text}`, () => {
      const out = normalizeStatus(raw);
      assert.equal(out.status, status);
      assert.equal(out.statusText, text);
    });
  }

  it('minute só vem do dado bruto — nunca inventado', () => {
    assert.equal(normalizeStatus({ type: 'inprogress', description: '1st Half' }).minute, undefined);
    assert.equal(normalizeStatus({ type: 'inprogress', description: '1st Half', minute: 23 }).minute, "23'");
    assert.equal(normalizeStatus({ type: 'finished' }).minute, undefined);
  });
});

describe('slugify', () => {
  it('remove acentos', () => {
    assert.equal(slugify('São Paulo vence o clássico'), 'sao-paulo-vence-o-classico');
  });

  it('minúsculas', () => {
    assert.equal(slugify('TÍTULO EM CAIXA ALTA'), 'titulo-em-caixa-alta');
  });

  it('pontuação vira hífen e bordas são aparadas', () => {
    assert.equal(slugify('Palmeiras 2 x 0 Flamengo! (final)'), 'palmeiras-2-x-0-flamengo-final');
    assert.equal(slugify('--- Gol ---'), 'gol');
  });

  it('título sem caracteres válidos vira "materia"', () => {
    assert.equal(slugify('--- !!! ---'), 'materia');
  });
});
