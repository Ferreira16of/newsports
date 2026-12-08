// New Sports — testes da navegação por data (§2.4): grade mensal,
// rótulo do dia e janela de 7 dias.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { dateNavLabel, dayGroupLabel, monthGrid, weekWindow } from './dateNav.js';
import { formatMonthYear } from './format.js';

describe('monthGrid', () => {
  it('grade 6x7 começando no domingo, com os dias fora do mês marcados', () => {
    // Dezembro de 2026: dia 1º é terça-feira.
    const grid = monthGrid(2026, 11);
    assert.equal(grid.length, 6);
    assert.ok(grid.every((row) => row.length === 7));
    assert.equal(grid[0][0].date, '2026-11-29');
    assert.equal(grid[0][0].inMonth, false);
    assert.equal(grid[0][2].date, '2026-12-01');
    assert.equal(grid[0][2].inMonth, true);
    assert.equal(grid[5][6].date, '2027-01-09');
  });
  it('fevereiro de 2026 (28 dias) cabe na grade sem vazar', () => {
    const grid = monthGrid(2026, 1);
    assert.equal(grid.flat().filter((c) => c.inMonth).length, 28);
    assert.equal(grid[0][0].date, '2026-02-01');
  });
});

describe('dateNavLabel', () => {
  it('hoje e amanhã ganham rótulo especial; os demais, dia da semana', () => {
    const today = new Date();
    const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    assert.ok(dateNavLabel(iso(today)).startsWith('Hoje, '));
    assert.ok(dateNavLabel(iso(tomorrow)).startsWith('Amanhã, '));
    assert.ok(dateNavLabel('2026-12-25').startsWith('sex, '));
  });
});

describe('weekWindow / dayGroupLabel', () => {
  it('janela de 7 dias centrada no dia selecionado (selecionado −3 … +3)', () => {
    const window = weekWindow('2026-12-08');
    assert.deepEqual(window, [
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
    ]);
  });
  it('rótulo do grupo: "08 dez · Hoje · terça-feira" para hoje', () => {
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    assert.ok(dayGroupLabel(iso).includes('· Hoje ·'));
  });
});

describe('formatMonthYear — só o mês com inicial maiúscula (item 7)', () => {
  it('"dezembro de 2026", não "Dezembro De 2026"', () => {
    assert.equal(formatMonthYear(2026, 11), 'Dezembro de 2026');
    assert.equal(formatMonthYear(2027, 0), 'Janeiro de 2027');
  });
});
