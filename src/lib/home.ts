import type { Article } from '../types';

export interface HomePartition {
  hero?: Article;
  numbered: Article[];
  latest: Article[];
}

/**
 * Particiona as matérias da home em destaque (hero), lista numerada
 * "Em destaque" e grade "Últimas notícias".
 *
 * Redesign 2026-12-08: cada matéria aparece no máximo uma vez. A grade
 * mostra só o que sobra depois do hero e dos 4 numerados — com 1 matéria,
 * a grade fica vazia e a seção "Últimas notícias" some da home (em vez de
 * repetir o destaque ou afirmar que não há notícias havendo matéria no ar).
 * Com poucas matérias, a cobertura é o hero + a lista numerada.
 */
export function partitionHomeArticles(articles: Article[]): HomePartition {
  const hero = articles.find((a) => a.featured) || articles[0];
  const rest = articles.filter((a) => a.id !== hero?.id);
  const numbered = rest.slice(0, 4);
  const latest = rest.slice(4, 10);
  return { hero, numbered, latest };
}
