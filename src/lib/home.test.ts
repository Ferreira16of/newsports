// New Sports — testes do Plantão da home (item 7, rodada 2): o widget
// mostra só o que o feed não mostra — nunca o mesmo conteúdo duas vezes
// na página.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildHomeFeed, selectPlantaoNotes } from './home.js';
import type { Article, QuickNote } from '../types.js';

const article = (id: string, title: string): Article => ({
  id,
  slug: `materia-${id}`,
  title,
  subtitle: '',
  content: '',
  coverImage: '',
  author: { name: 'Redação', role: 'Editor', avatar: '' },
  category: 'Geral',
  tags: [],
  publishedAt: '2026-12-08T10:00:00.000Z',
});

const note = (id: string, text: string): QuickNote => ({
  id,
  text,
  category: 'URGENTE',
  authorName: 'Redação',
  publishedAt: '2026-12-08T11:00:00.000Z',
});

describe('selectPlantaoNotes — Plantão só com o que o feed não mostra (item 7)', () => {
  it('1 matéria + nota-espelho do mesmo texto: o Plantão fica vazio (widget some)', () => {
    const notes = [note('n1', 'O New Sports está no ar!')];
    const feed = buildHomeFeed([article('a1', 'O New Sports está no ar!')], notes);
    assert.deepEqual(selectPlantaoNotes(notes, feed), []);
  });

  it('nota já no feed pelo id sai; nota nova, fora do feed, fica', () => {
    const inFeed = note('n1', 'Gol do Viking aos 13 minutos');
    const fresh = note('n2', 'Escalação do Feyenoord confirmada');
    const feed = buildHomeFeed([], [inFeed]);
    assert.deepEqual(selectPlantaoNotes([inFeed, fresh], feed), [fresh]);
  });

  it('casa por texto normalizado (caixa e acento não escondem a duplicata)', () => {
    const notes = [note('n1', 'O NEW SPORTS está no ar!')];
    const feed = buildHomeFeed([article('a1', 'O New Sports está no ar!')], notes);
    assert.deepEqual(selectPlantaoNotes(notes, feed), []);
  });

  it('nota além do limite do feed (12 itens) continua no Plantão — não duplica nada visível', () => {
    const many = Array.from({ length: 12 }, (_, i) => note(`old-${i}`, `Nota antiga ${i}`));
    const beyond = note('n13', 'Nota além do limite do feed');
    const feed = buildHomeFeed([], [...many, beyond]);
    assert.deepEqual(selectPlantaoNotes([beyond], feed), [beyond]);
  });

  it('sem feed, todas as notas ficam; sem notas, vazio', () => {
    const notes = [note('n1', 'Algo novo')];
    assert.deepEqual(selectPlantaoNotes(notes, []), notes);
    assert.deepEqual(selectPlantaoNotes([], buildHomeFeed([article('a1', 'Título')], [])), []);
  });
});
