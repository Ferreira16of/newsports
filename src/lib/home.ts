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
 * Com muitas matérias, a grade mostra só o que sobra depois dos 4
 * numerados (sem repetir). Com poucas matérias, a grade reutiliza as
 * mesmas da lista numerada — e o destaque, quando ele é a única matéria —
 * em vez de afirmar que não há notícias publicadas havendo matéria no ar.
 */
export function partitionHomeArticles(articles: Article[]): HomePartition {
  const hero = articles.find((a) => a.featured) || articles[0];
  const rest = articles.filter((a) => a.id !== hero?.id);
  const numbered = rest.slice(0, 4);
  const latest = rest.length > 4 ? rest.slice(4, 10) : rest.length > 0 ? rest : hero ? [hero] : [];
  return { hero, numbered, latest };
}
