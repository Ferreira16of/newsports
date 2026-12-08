// New Sports — verificação item 4, rodada 3 (2026-12-08): "Ver mais" por
// liga na home.
//
// A verificação da rodada 2 não encontrou o botão em lugar nenhum — mas
// em todas as ligas mostrados = total naquele dia (57 jogos, 13 ligas,
// nenhuma com mais de 10 jogos), então não havia nada oculto: não era
// bug. O mecanismo já existia: o LiveHub passa pageSize={10} e o
// MatchGroup mostra "Ver mais (N jogos)" quando a liga tem mais jogos
// que a página. Estes testes provam, com FIXTURES DE TESTE (dados
// inventados só para o teste, nunca conteúdo de produção), que o botão
// aparece e some nos casos certos. Não tocam em rede nem no Supabase.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import MatchGroup from '../src/components/MatchGroup.js';
import type { Match } from '../src/types.js';

const ROOT = join(import.meta.dirname, '..');
const src = (p: string) => readFileSync(join(ROOT, p), 'utf8');

function match(id: number, home: string, away: string): Match {
  return {
    id,
    externalId: id,
    tournament: { id: 1, name: 'Liga de Teste' },
    status: 'finished',
    statusText: 'Fim de jogo',
    startTimestamp: 1765272000 + id * 3600,
    homeTeam: { id: id * 2, name: home },
    awayTeam: { id: id * 2 + 1, name: away },
    homeScore: { current: 1 },
    awayScore: { current: 0 },
  };
}

function renderGroup(matches: Match[], pageSize = 10) {
  return renderToStaticMarkup(
    createElement(MatchGroup, {
      name: 'Liga de Teste',
      matches,
      pageSize,
      defaultOpen: true,
      children: (visible: Match[]) =>
        visible.map((m) => createElement('span', { key: String(m.id) }, `${m.homeTeam?.name} x ${m.awayTeam?.name}`)),
    }),
  );
}

describe('MatchGroup — "Ver mais" por liga', () => {
  it('com 12 jogos e pageSize 10: mostra "Ver mais (2 jogos)" e só os 10 primeiros', () => {
    const list = Array.from({ length: 12 }, (_, i) => match(i + 1, `Casa ${i + 1}`, `Fora ${i + 1}`));
    const html = renderGroup(list);
    assert.ok(html.includes('Ver mais (2 jogos)'), 'botão "Ver mais (2 jogos)" não apareceu com jogos ocultos');
    assert.ok(html.includes('10/12'), 'contador não mostra 10/12');
    assert.ok(html.includes('Casa 10 x Fora 10'), '10º jogo sumiu da página');
    assert.ok(!html.includes('Casa 11 x Fora 11'), '11º jogo vazou sem expandir');
    assert.ok(!html.includes('Casa 12 x Fora 12'), '12º jogo vazou sem expandir');
    assert.ok(!html.includes('Ver menos'), '"Ver menos" não deveria aparecer antes de expandir');
  });

  it('com 11 jogos e pageSize 10: singular "Ver mais (1 jogo)"', () => {
    const list = Array.from({ length: 11 }, (_, i) => match(i + 1, `Casa ${i + 1}`, `Fora ${i + 1}`));
    const html = renderGroup(list);
    assert.ok(html.includes('Ver mais (1 jogo)'), 'botão não usou o singular "1 jogo"');
    assert.ok(html.includes('10/11'), 'contador não mostra 10/11');
  });

  it('com 5 jogos e pageSize 10: sem botão — não há nada oculto', () => {
    const list = Array.from({ length: 5 }, (_, i) => match(i + 1, `Casa ${i + 1}`, `Fora ${i + 1}`));
    const html = renderGroup(list);
    assert.ok(!html.includes('Ver mais'), 'botão "Ver mais" apareceu sem jogo oculto (botão morto)');
    assert.ok(html.includes('5/5'), 'contador não mostra 5/5');
    assert.ok(html.includes('Casa 5 x Fora 5'), 'último jogo sumiu');
  });

  it('com 10 jogos e pageSize 10: sem botão — o limite exato não esconde nada', () => {
    const list = Array.from({ length: 10 }, (_, i) => match(i + 1, `Casa ${i + 1}`, `Fora ${i + 1}`));
    const html = renderGroup(list);
    assert.ok(!html.includes('Ver mais'), 'botão "Ver mais" apareceu com exatamente pageSize jogos');
    assert.ok(html.includes('10/10'), 'contador não mostra 10/10');
  });
});

describe('LiveHub — paginação por liga ligada', () => {
  it('passa pageSize={10} para o MatchGroup (ligas com 11+ jogos paginam)', () => {
    const code = src('src/components/LiveHub.tsx');
    assert.ok(code.includes('<MatchGroup'), 'LiveHub não renderiza MatchGroup');
    assert.ok(code.includes('pageSize={10}'), 'LiveHub não limita a página em 10 jogos por liga');
  });
});
