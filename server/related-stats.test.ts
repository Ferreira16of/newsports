// New Sports — verificação item 5 (2026-12-08): relacionadas, donut e
// "Outros jogos da rodada" com 1 única matéria no banco.
//
// Com 1 matéria, a tira de relacionadas some e o donut mostra
// "indisponível" quando não há stats — comportamento correto, não bug.
// Estes testes provam, com FIXTURES DE TESTE (dados inventados só
// para o teste, nunca conteúdo de produção), que cada peça renderiza
// quando há dado real. Não tocam em rede nem no Supabase.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { selectRelated } from '../src/lib/home.js';
import { selectRoundMatches } from '../src/lib/match.js';
import StatsDonut from '../src/components/StatsDonut.js';
import type { Article, Match, MatchStats } from '../src/types.js';

const ROOT = join(import.meta.dirname, '..');
const src = (p: string) => readFileSync(join(ROOT, p), 'utf8');

// --- fixtures de teste (não são conteúdo de produção) ---

function article(id: string, slug: string, category: Article['category'] = 'Futebol Brasileiro'): Article {
  return {
    id,
    slug,
    title: `Matéria de teste ${id}`,
    subtitle: '',
    content: '',
    coverImage: '',
    author: { name: 'Redação', role: 'NS', avatar: '' },
    category,
    tags: [],
    publishedAt: new Date().toISOString(),
  };
}

/** Stats de teste: jogo fictício com 24 finalizações no total. */
const STATS_FIXTURE: MatchStats = {
  possession: [58, 42],
  shotsTotal: [14, 10],
  shotsOnTarget: [6, 4],
  bigChances: [3, 1],
  corners: [7, 3],
  fouls: [11, 13],
  yellowCards: [2, 3],
  redCards: [0, 0],
  passes: [512, 388],
  passAccuracy: [87, 81],
};

function match(id: number, tournamentName: string): Match {
  return {
    id,
    externalId: id,
    tournament: { id: 1, name: tournamentName },
    status: 'finished',
    statusText: 'Fim de jogo',
    startTimestamp: 1765272000,
    homeTeam: { id: 1, name: 'Time A' },
    awayTeam: { id: 2, name: 'Time B' },
    homeScore: { current: 2 },
    awayScore: { current: 1 },
  };
}

describe('selectRelated — tira "Continue lendo" (ArticleDetailView)', () => {
  it('com 2+ matérias: devolve as outras, sem a atual', () => {
    const list = [article('1', 'materia-1'), article('2', 'materia-2'), article('3', 'materia-3')];
    const rel = selectRelated(list, 'materia-1');
    assert.equal(rel.length, 2);
    assert.deepEqual(rel.map((a) => a.slug), ['materia-2', 'materia-3']);
  });

  it('com só 1 matéria: devolve [] — a tira some (correto)', () => {
    assert.deepEqual(selectRelated([article('1', 'materia-1')], 'materia-1'), []);
  });

  it('respeita o limite de 6', () => {
    const list = Array.from({ length: 8 }, (_, i) => article(String(i + 1), `materia-${i + 1}`));
    assert.equal(selectRelated(list, 'materia-1').length, 6);
  });

  it('a view só renderiza a tira quando há relacionadas', () => {
    const code = src('src/views/ArticleDetailView.tsx');
    assert.ok(code.includes('selectRelated(rel, slug)'), 'view não usa selectRelated');
    assert.ok(code.includes('related-strip-section'), 'view não tem a tira horizontal');
    assert.ok(code.includes('{related.length > 0 && ('), 'tira não é condicionada a related.length > 0');
    assert.ok(code.includes('article-rail-related'), 'trilho desktop de relacionadas sumiu');
  });
});

describe('StatsDonut — donut de estatísticas (MatchSummaryPanel)', () => {
  it('com stats: renderiza o donut com o total de finalizações no centro', () => {
    const html = renderToStaticMarkup(
      createElement(StatsDonut, { stats: STATS_FIXTURE, homeLabel: 'Time A', awayLabel: 'Time B' }),
    );
    assert.ok(html.includes('stats-donut'), 'donut não renderizou');
    assert.ok(html.includes('<b>24</b>'), 'total de finalizações (14+10=24) não está no centro');
    assert.ok(html.includes('finalizações'), 'rótulo do total sumiu');
    // Legenda com valores mono: "Time A · <b>14</b>" (vencedor em destaque).
    assert.ok(html.includes('Time A'), 'legenda do mandante sumiu');
    assert.ok(html.includes('<b>14</b>'), 'valor do mandante (14) não está em mono na legenda');
    assert.ok(html.includes('Time B'), 'legenda do visitante sumiu');
    assert.ok(html.includes('<b>10</b>'), 'valor do visitante (10) não está em mono na legenda');
    // Seletor de métrica do donut 168px (Finalizações · Posse · Chutes no gol).
    assert.ok(html.includes('Finalizações'), 'seletor de métrica sem Finalizações');
    assert.ok(html.includes('Posse'), 'seletor de métrica sem Posse');
    assert.ok(html.includes('Chutes no gol'), 'seletor de métrica sem Chutes no gol');
    assert.ok(html.includes('width="168"'), 'donut não cresceu para 168px');
  });

  it('com stats: renderiza as barras comparativas por métrica', () => {
    const html = renderToStaticMarkup(
      createElement(StatsDonut, { stats: STATS_FIXTURE, homeLabel: 'Time A', awayLabel: 'Time B' }),
    );
    for (const label of ['Posse de bola', 'Finalizações', 'Escanteios', 'Faltas', 'Precisão de passes']) {
      assert.ok(html.includes(label), `linha de estatística "${label}" não renderizou`);
    }
    assert.ok(html.includes('58%'), 'posse do mandante (58%) não renderizou');
    assert.ok(html.includes('87%'), 'precisão de passes do mandante (87%) não renderizou');
  });

  it('com stats null: a view mostra "Estatísticas indisponíveis" (correto)', () => {
    const code = src('src/views/MatchDetailView.tsx');
    assert.ok(code.includes('Estatísticas indisponíveis'), 'estado null sem "Estatísticas indisponíveis"');
    assert.ok(code.includes('A fonte não forneceu estatísticas'), 'texto do estado vazio sumiu');
  });

  it('rodada 3: a página de detalhe NÃO usa mais o donut — os cartões por grupo são a apresentação única', () => {
    const code = src('src/views/MatchDetailView.tsx');
    assert.ok(!code.includes('<StatsDonut'), 'MatchDetailView ainda renderiza StatsDonut (rosca duplicando os cartões)');
    assert.ok(!code.includes('import StatsDonut'), 'MatchDetailView ainda importa StatsDonut');
    assert.ok(code.includes('<MatchStatsGroups'), 'view não usa MatchStatsGroups');
    assert.ok(code.includes('displayGroups.length > 0'), 'cartões não são condicionados a displayGroups.length > 0');
    assert.ok(code.includes('{displayStats && displayGroups.length > 0 ? ('), 'seção não exige stats + grupos');
    // O componente continua existindo: o painel lateral o usa.
    const panel = src('src/components/MatchSummaryPanel.tsx');
    assert.ok(panel.includes('<StatsDonut'), 'MatchSummaryPanel perdeu o StatsDonut');
  });
});

describe('selectRoundMatches — "Outros jogos da rodada" (MatchDetailView)', () => {
  it('existe a seção e ela vem do calendário do dia (dado real da API)', () => {
    const code = src('src/views/MatchDetailView.tsx');
    assert.ok(code.includes('match-round'), 'seção .match-round não existe');
    assert.ok(code.includes('Outros jogos da rodada'), 'título da seção sumiu');
    assert.ok(code.includes('getCalendar(dateStr)'), 'jogos não vêm de getCalendar');
    assert.ok(code.includes('{roundMatches.length > 0 ? ('), 'seção não é condicionada a roundMatches.length > 0');
    assert.ok(code.includes('selectRoundMatches(list, id,'), 'view não usa selectRoundMatches');
  });

  it('com outros jogos da mesma competição no dia: devolve até 3, sem o atual', () => {
    const list = [
      match(1, 'Brasileirão Série A'),
      match(2, 'Brasileirão Série A'),
      match(3, 'Brasileirão Série A'),
      match(4, 'Brasileirão Série A'),
      match(5, 'Brasileirão Série A'),
    ];
    const round = selectRoundMatches(list, 1, 'Brasileirão Série A');
    assert.equal(round.length, 3);
    assert.deepEqual(round.map((m) => m.id), [2, 3, 4]);
  });

  it('exclui jogos de outra competição no mesmo dia', () => {
    const list = [match(1, 'Brasileirão Série A'), match(2, 'Copa do Brasil'), match(3, 'Brasileirão Série A')];
    assert.deepEqual(selectRoundMatches(list, 1, 'Brasileirão Série A').map((m) => m.id), [3]);
  });

  it('sem outro jogo no dia: devolve [] — a seção some (correto)', () => {
    assert.deepEqual(selectRoundMatches([match(1, 'Brasileirão Série A')], 1, 'Brasileirão Série A'), []);
    assert.deepEqual(selectRoundMatches([], 1, 'Brasileirão Série A'), []);
  });
});
