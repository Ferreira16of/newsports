// New Sports — testes da partição da home e do formato curto de data.
// Cobre o defeito da home vazia ("Ainda não há notícias publicadas" com
// matéria no ar) e da data truncada no feed ao vivo ("8 de dez. de 2026...").
// Usa só dados de teste locais; nada toca o Supabase de produção.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { partitionHomeArticles } from '../src/lib/home.js';
import { formatDateShort } from '../src/lib/format.js';
import type { Article } from '../src/types.js';

function article(id: string, featured = false): Article {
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
    publishedAt: '2026-12-08T11:28:00.000Z',
    featured,
  };
}

describe('partitionHomeArticles — grade "Últimas notícias" nunca mente', () => {
  it('sem matérias: tudo vazio', () => {
    assert.deepEqual(partitionHomeArticles([]), { hero: undefined, numbered: [], latest: [] });
  });

  it('1 matéria: o destaque também aparece na grade', () => {
    const [a] = [article('1')];
    const { hero, numbered, latest } = partitionHomeArticles([a]);
    assert.equal(hero?.id, '1');
    assert.deepEqual(numbered, []);
    assert.deepEqual(latest.map((x) => x.id), ['1']);
  });

  it('3 matérias: lista numerada com 2 e grade com as mesmas 2', () => {
    const list = [article('1'), article('2'), article('3')];
    const { hero, numbered, latest } = partitionHomeArticles(list);
    assert.equal(hero?.id, '1');
    assert.deepEqual(numbered.map((x) => x.id), ['2', '3']);
    assert.deepEqual(latest.map((x) => x.id), ['2', '3']);
  });

  it('6 matérias: numerados 4, grade com o restante (1)', () => {
    const list = Array.from({ length: 6 }, (_, i) => article(String(i + 1)));
    const { numbered, latest } = partitionHomeArticles(list);
    assert.deepEqual(numbered.map((x) => x.id), ['2', '3', '4', '5']);
    assert.deepEqual(latest.map((x) => x.id), ['6']);
  });

  it('12 matérias: numerados 4, grade com 6 (sem repetir os numerados)', () => {
    const list = Array.from({ length: 12 }, (_, i) => article(String(i + 1)));
    const { numbered, latest } = partitionHomeArticles(list);
    assert.deepEqual(numbered.map((x) => x.id), ['2', '3', '4', '5']);
    assert.deepEqual(latest.map((x) => x.id), ['6', '7', '8', '9', '10', '11']);
  });

  it('matéria marcada como destaque vira hero mesmo sem ser a primeira', () => {
    const list = [article('1'), article('2', true), article('3')];
    const { hero, numbered } = partitionHomeArticles(list);
    assert.equal(hero?.id, '2');
    assert.deepEqual(numbered.map((x) => x.id), ['1', '3']);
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
