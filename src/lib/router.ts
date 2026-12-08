/**
 * Roteamento SPA do New Sports — extraído de App.tsx para que
 * componentes (ex.: SearchPalette) possam navegar sem importar o App
 * (sem ciclo de importação).
 */
export type Page =
  | 'home'
  | 'news'
  | 'article'
  | 'notes'
  | 'live'
  | 'calendar'
  | 'match'
  | 'admin'
  | 'teams'
  | 'auth'
  | 'authCallback';

export interface Route {
  page: Page;
  value?: string;
}

export function routeFromPath(path: string): Route {
  if (path.startsWith('/noticias/')) return { page: 'article', value: decodeURIComponent(path.slice(10)) };
  if (path === '/noticias') return { page: 'news' };
  if (path === '/notas') return { page: 'notes' };
  if (path === '/ao-vivo') return { page: 'live' };
  if (path === '/calendario') return { page: 'calendar' };
  if (path.startsWith('/jogo/')) return { page: 'match', value: decodeURIComponent(path.slice(6)) };
  if (path === '/admin') return { page: 'admin' };
  if (path === '/meus-times') return { page: 'teams' };
  if (path === '/entrar') return { page: 'auth' };
  if (path === '/auth/callback') return { page: 'authCallback' };
  return { page: 'home' };
}

export function navigate(path: string): void {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
