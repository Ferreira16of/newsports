import type { ReactNode } from 'react';

/**
 * Barra de ação fixa no rodapé (mobile, Eventbrite): usada no match
 * center (Acompanhar + Refresh) e na matéria (Compartilhar + Copiar +
 * Topo). No mobile fica acima da BottomTabBar; some no desktop.
 */
export default function StickyActionBar({ children }: { children: ReactNode }) {
  return <div className="sticky-action-bar">{children}</div>;
}
