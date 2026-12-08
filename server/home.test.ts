// New Sports — testes do feed único da home (buildHomeFeed) e do
// formato curto de data. Redesign total 2026-12-08: partitionHomeArticles
// morreu; matérias e notas viram um feed cronológico único com
// agrupadores de data. Usa só dados de teste locais; nada toca o
// Supabase de produção.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildHomeFeed, groupNotesByRecency } from '../src/lib/home.js';
import { formatDateShort } from '../src/lib/format.js';
import type { Article, QuickNote } from '../src/types.js';

function article(id: string, publishedAt: string, featured = false): Article {
  return {
    id,
    slug: `materia-${id}`,
    title: `Matéria ${id}`,
    subtitle: '',
    content: '',
    coverImage: '',
    author: { name: 'Redação', role: 'NS', avatar: '' },
    category: 'Geral',
    tags: [],
    publishedAt,
    featured,
  };
}

function note(id: string, publishedAt: string, category: QuickNote['category'] = 'BASTIDORES'): QuickNote {
  return {
    id,
    text: `Nota ${id}`,
    category,
    authorName: 'Plantão',
    publishedAt,
  };
}

describe('buildHomeFeed — feed único cronológico (matérias + notas)', () => {
  it('sem conteúdo: nenhum grupo', () => {
    assert.deepEqual(buildHomeFeed([], []), []);
  });

  it('ordena por data desc e agrupa por dia ("Hoje")', () => {
    const now = new Date().toISOString();
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const groups = buildHomeFeed([article('1', hourAgo), article('2', now)], [note('1', now)]);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].label, 'Hoje');
    assert.equal(groups[0].items.length, 3);
    // A mais recente primeiro.
    assert.equal(groups[0].items[0].publishedAt, now);
  });

  it('separa "Hoje" de "Ontem"', () => {
    const now = new Date().toISOString();
    const yesterday = new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString();
    const groups = buildHomeFeed([article('1', now)], [note('1', yesterday)]);
    assert.deepEqual(
      groups.map((g) => g.label),
      ['Hoje', 'Ontem'],
    );
  });

  it('respeita o limite de itens', () => {
    const list = Array.from({ length: 15 }, (_, i) =>
      article(String(i + 1), new Date(Date.now() - i * 60 * 1000).toISOString()),
    );
    const groups = buildHomeFeed(list, [], 12);
    const total = groups.reduce((n, g) => n + g.items.length, 0);
    assert.equal(total, 12);
  });

  it('cada item aparece no máximo uma vez', () => {
    const now = new Date().toISOString();
    const groups = buildHomeFeed([article('1', now)], [note('1', now)]);
    const ids = groups.flatMap((g) => g.items.map((i) => i.id));
    assert.equal(new Set(ids).size, ids.length);
  });
});

describe('groupNotesByRecency — agrupadores do live blog', () => {
  it('nota de agora vai para "Agora"', () => {
    const groups = groupNotesByRecency([note('1', new Date().toISOString())]);
    assert.equal(groups[0].label, 'Agora');
  });

  it('nota de ontem vai para "Ontem"', () => {
    const groups = groupNotesByRecency([
      note('1', new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString()),
    ]);
    assert.equal(groups[0].label, 'Ontem');
  });
});

describe('formatDateShort — cabe na coluna do feed ao vivo', () => {
  it('formata "8 dez, 11:00"', () => {
    const d = new Date(2026, 11, 8, 11, 0);
    assert.equal(formatDateShort(d.toISOString()), '8 dez, 11:00');
  });

  it('aceita timestamp em segundos', () => {
    const d = new Date(2026, 11, 8, 11, 0);
    assert.equal(formatDateShort(Math.floor(d.getTime() / 1000)), '8 dez, 11:00');
  });

  it('valor vazio vira "Agora"', () => {
    assert.equal(formatDateShort(''), 'Agora');
    assert.equal(formatDateShort(undefined), 'Agora');
  });
});
