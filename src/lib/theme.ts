/**
 * Temas claro/escuro/sistema (§9 da especificação do redesign).
 *
 * - Escolha do usuário: 'light' | 'dark' | 'system', padrão 'system'.
 * - Fonte de verdade: localStorage, chave `ns-theme`. Logado, a conta
 *   (`user_prefs.theme`, migração 003) é a fonte e o localStorage é o
 *   espelho — a sincronização vive em `src/lib/account.ts` + `useTheme`.
 * - O tema resolvido é aplicado como `data-theme` no <html> (o CSS é
 *   por atributo; nada de `prefers-color-scheme` direto no CSS).
 * - O script inline no <head> de index.html aplica o mesmo algoritmo
 *   antes da primeira pintura (anti-flash); este módulo é a versão
 *   usada pelo React depois do carregamento.
 */

export type ThemeChoice = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_KEY = 'ns-theme';
export const THEME_EVENT = 'ns:theme-change';

/** Cor do meta theme-color por tema resolvido (§9.1). */
export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#E9EEF5',
  dark: '#0A1E33',
};

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function loadThemeChoice(): ThemeChoice {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (isThemeChoice(raw)) return raw;
  } catch {
    /* armazenamento indisponível: segue o padrão */
  }
  return 'system';
}

export function systemIsDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveTheme(choice: ThemeChoice, systemDark = systemIsDark()): ResolvedTheme {
  if (choice === 'light') return 'light';
  if (choice === 'dark') return 'dark';
  return systemDark ? 'dark' : 'light';
}

/** Aplica o tema resolvido no documento (atributo + color-scheme + meta). */
export function applyThemeChoice(choice: ThemeChoice, systemDark?: boolean): ResolvedTheme {
  const resolved = resolveTheme(choice, systemDark);
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[resolved]);
  }
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    /* armazenamento indisponível */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { choice, resolved } }));
  }
  return resolved;
}
