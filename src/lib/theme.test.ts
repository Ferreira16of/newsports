// New Sports — testes da resolução de tema (§9.2): Claro / Escuro /
// Sistema (com prefers-color-scheme claro e escuro simulados).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isThemeChoice, resolveTheme, THEME_COLORS } from './theme.js';

describe('resolveTheme', () => {
  it('Claro e Escuro vencem o sistema', () => {
    assert.equal(resolveTheme('light', true), 'light');
    assert.equal(resolveTheme('light', false), 'light');
    assert.equal(resolveTheme('dark', true), 'dark');
    assert.equal(resolveTheme('dark', false), 'dark');
  });
  it('Sistema segue o prefers-color-scheme', () => {
    assert.equal(resolveTheme('system', true), 'dark');
    assert.equal(resolveTheme('system', false), 'light');
  });
});

describe('isThemeChoice / THEME_COLORS', () => {
  it('só aceita os três valores válidos', () => {
    assert.equal(isThemeChoice('light'), true);
    assert.equal(isThemeChoice('dark'), true);
    assert.equal(isThemeChoice('system'), true);
    assert.equal(isThemeChoice('auto'), false);
    assert.equal(isThemeChoice(null), false);
    assert.equal(isThemeChoice(undefined), false);
  });
  it('meta theme-color: claro #E9EEF5, escuro #0A1E33 (spec §9.1)', () => {
    assert.equal(THEME_COLORS.light, '#E9EEF5');
    assert.equal(THEME_COLORS.dark, '#0A1E33');
  });
});
