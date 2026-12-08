// New Sports — guarda de layout do match center (2026-12-08).
// O detalhe do jogo estourava a borda direita em 1365px (sidebar
// aberta): `.lineup-cards` com `1fr 1fr` puro deixava o min-content do
// card (nome longo + badge + padding) crescer além da fração, o grid
// empurrava o rail e a página ganhava rolagem horizontal. E o topo do
// `.match-rail` (sticky, 88px) deslizava para baixo da barra fixa do
// placar (64px topbar + ~41px compacta) e ficava coberto.
// Estes testes leem o CSS estático e quebram se a correção regredir.
// Não tocam em rede nem no Supabase.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const src = (p: string) => readFileSync(join(ROOT, p), 'utf8');

// Regras, sem comentários: os comentários documentam os valores e
// citam as medidas antigas (ex.: "88px", "1fr 1fr puro").
const rules = () => src('src/index.css').replace(/\/\*[\s\S]*?\*\//g, '');

// Primeira ocorrência de `.sel { ... }` (a regra base, antes do
// `@media (min-width: 1024px)` do desktop).
const baseRule = (css: string, sel: string) => {
  const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `regra ${sel} não encontrada no CSS`);
  return m[1];
};

const topOf = (css: string, sel: string) => {
  const m = baseRule(css, sel).match(/top:\s*(\d+)px/);
  assert.ok(m, `${sel} não define top em px`);
  return Number(m[1]);
};

describe('escalações sem overflow', () => {
  it('.lineup-cards nunca usa 1fr 1fr puro', () => {
    // Escopo: só as regras de .lineup-cards. Outras grades (ex.:
    // .editor-form-row no admin) usam 1fr 1fr legitimamente.
    const bodies = [...rules().matchAll(/\.lineup-cards\s*\{([^}]*)\}/g)].map((m) => m[1]);
    assert.ok(bodies.length > 0, 'nenhuma regra .lineup-cards encontrada');
    for (const body of bodies) {
      assert.ok(
        !body.includes('grid-template-columns: 1fr 1fr'),
        `.lineup-cards voltou a ter grid-template-columns: 1fr 1fr (${body.trim()})`,
      );
    }
  });
  it('.lineup-cards usa minmax(0, 1fr) na regra base', () => {
    assert.ok(
      baseRule(rules(), '.lineup-cards').includes('grid-template-columns: minmax(0, 1fr)'),
      '.lineup-cards base não usa grid-template-columns: minmax(0, 1fr)',
    );
  });
  it('container query do rail: 2 colunas só com rail >= 620px', () => {
    const css = rules();
    const m = css.match(/@container\s*\(min-width:\s*620px\)\s*\{([\s\S]*?)\n\}/);
    assert.ok(m, 'falta @container (min-width: 620px) para as escalações');
    assert.ok(m[1].includes('.lineup-cards'), 'a container query não rege .lineup-cards');
    assert.ok(
      m[1].includes('grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)'),
      'a container query não usa minmax(0, 1fr) minmax(0, 1fr)',
    );
  });
  it('.match-rail é o container (inline-size) da query', () => {
    assert.ok(
      baseRule(rules(), '.match-rail').includes('container-type: inline-size'),
      '.match-rail não define container-type: inline-size',
    );
  });
  it('blindagem min-width: 0 na cadeia match-columns > rail > lineup', () => {
    const css = rules();
    for (const sel of ['.match-columns > *', '.match-rail', '.match-rail > *', '.lineup-cards', '.lineup-side']) {
      assert.ok(
        baseRule(css, sel).includes('min-width: 0'),
        `${sel} não tem min-width: 0`,
      );
    }
  });
  it('LineupCard: cabeçalho com min-w-0 e h3 com quebra de palavra', () => {
    const code = src('src/views/MatchDetailView.tsx');
    assert.ok(code.includes('<div className="min-w-0">'), 'LineupCard perdeu o min-w-0 no div do cabeçalho');
    assert.ok(code.includes('[overflow-wrap:anywhere]'), 'h3 do LineupCard perdeu o overflow-wrap: anywhere');
    assert.ok(code.includes('inline-block shrink-0 bg-[#0A1E33]'), 'badge de formação do LineupCard perdeu o shrink-0');
  });
});

describe('sobreposição do placar compacto', () => {
  it('.match-rail fica abaixo da barra fixa (top >= 105px)', () => {
    // 64px topbar + ~41px barra compacta = 105px.
    assert.ok(topOf(rules(), '.match-rail') >= 105, `.match-rail top < 105px (${topOf(rules(), '.match-rail')}px)`);
  });
  it('.match-section scroll-margin-top fica abaixo do rail e dos segmentos', () => {
    const css = rules();
    const margin = Number(baseRule(css, '.match-section').match(/scroll-margin-top:\s*(\d+)px/)?.[1]);
    assert.ok(margin > topOf(css, '.match-rail'), `scroll-margin-top (${margin}px) <= top do rail`);
    // Segmentos mobile grudados em 97px + ~51px de altura = 148px.
    assert.ok(margin >= 148, `scroll-margin-top (${margin}px) < 148px: âncora ficaria sob os segmentos no mobile`);
  });
  it('.match-segments (mobile) gruda abaixo da barra compacta (top >= 97px)', () => {
    // 56px topbar mobile + ~41px barra compacta = 97px. Antes era 56px
    // e a barra fixa cobria os segmentos ao rolar.
    assert.ok(topOf(rules(), '.match-segments') >= 97, `.match-segments top < 97px (${topOf(rules(), '.match-segments')}px)`);
  });
});

describe('home e ao-vivo: mesma blindagem', () => {
  it('.home-layout e .live-layout têm coluna minmax(0, 1fr) já na base', () => {
    const css = rules();
    for (const sel of ['.home-layout', '.live-layout', '.match-columns']) {
      assert.ok(
        baseRule(css, sel).includes('grid-template-columns: minmax(0, 1fr)'),
        `${sel} base não usa grid-template-columns: minmax(0, 1fr)`,
      );
    }
  });
  it('filhos diretos de .home-layout e .live-layout têm min-width: 0', () => {
    const css = rules();
    for (const sel of ['.home-layout > *', '.live-layout > *']) {
      assert.ok(baseRule(css, sel).includes('min-width: 0'), `${sel} não tem min-width: 0`);
    }
  });
  it('ScoreRow e FeedTimeline já usam minmax(0, 1fr) nos trilhos de texto', () => {
    const css = rules();
    assert.ok(
      baseRule(css, '.score-row-head').includes('minmax(0, 1fr)'),
      '.score-row-head perdeu o minmax(0, 1fr)',
    );
    assert.ok(
      baseRule(css, '.feed-item').includes('minmax(0, 1fr)'),
      '.feed-item perdeu o minmax(0, 1fr)',
    );
    assert.ok(
      baseRule(css, '.feed-article .feed-body').includes('minmax(0, 1fr)'),
      '.feed-article .feed-body perdeu o minmax(0, 1fr)',
    );
  });
});

describe('sem máscara global de overflow', () => {
  it('nenhum overflow-x: hidden/clip escondendo o problema', () => {
    const css = rules();
    assert.ok(!css.includes('overflow-x: hidden'), 'CSS contém overflow-x: hidden — máscara, não correção');
    assert.ok(!css.includes('overflow-x: clip'), 'CSS contém overflow-x: clip — máscara, não correção');
  });
});
