import { useCallback, useEffect, useState } from 'react';
import { applyThemeChoice, loadThemeChoice, resolveTheme, systemIsDark, THEME_EVENT, type ResolvedTheme, type ThemeChoice } from './theme';

/**
 * Hook de tema (§9.2–9.3): lê `ns-theme`, resolve Sistema via
 * `matchMedia` e troca AO VIVO quando o sistema muda (ouvinte de
 * MediaQueryList), sem reload. Todas as instâncias do hook no app
 * ficam sincronizadas pelo evento `ns:theme-change` (o seletor aparece
 * na top bar, no menu "…" e em /meus-times — o estado é o mesmo).
 *
 * `persist` (opcional) é chamado em cada troca para espelhar a escolha
 * na conta logada (`user_prefs.theme`); sem login, só localStorage.
 */
export function useTheme(persist?: (choice: ThemeChoice) => void) {
  const [choice, setChoiceState] = useState<ThemeChoice>(() => loadThemeChoice());
  const [resolved, setResolved] = useState<ResolvedTheme>(() => resolveTheme(loadThemeChoice()));

  useEffect(() => {
    // Aplica o tema na montagem (o script inline do index.html já fez
    // isso antes da primeira pintura; aqui só garantimos consistência
    // com o estado do React).
    setResolved(applyThemeChoice(loadThemeChoice()));

    const onSystemChange = () => {
      const current = loadThemeChoice();
      if (current === 'system') setResolved(applyThemeChoice('system'));
    };
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onSystemChange);
    else media.addListener(onSystemChange);

    const onThemeEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ choice: ThemeChoice; resolved: ResolvedTheme }>).detail;
      if (detail) {
        setChoiceState(detail.choice);
        setResolved(detail.resolved);
      }
    };
    window.addEventListener(THEME_EVENT, onThemeEvent);
    return () => {
      if (typeof media.removeEventListener === 'function') media.removeEventListener('change', onSystemChange);
      else media.removeListener(onSystemChange);
      window.removeEventListener(THEME_EVENT, onThemeEvent);
    };
  }, []);

  const setChoice = useCallback(
    (next: ThemeChoice) => {
      setChoiceState(next);
      setResolved(applyThemeChoice(next, systemIsDark()));
      persist?.(next);
    },
    [persist],
  );

  return { choice, resolved, setChoice };
}
