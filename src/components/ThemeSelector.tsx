import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemeChoice } from '../lib/theme';

const OPTIONS: Array<{ key: ThemeChoice; label: string; icon: typeof Sun }> = [
  { key: 'light', label: 'Claro', icon: Sun },
  { key: 'dark', label: 'Escuro', icon: Moon },
  { key: 'system', label: 'Sistema', icon: Monitor },
];

/**
 * Seletor de tema (§9.2): segmented Claro / Escuro / Sistema, com
 * ícone + rótulo curto, estado ativo em acento. O mesmo estado em
 * todos os lugares onde aparece (top bar desktop, menu "…" mobile,
 * /meus-times) — a fonte é o hook `useTheme`, não o componente.
 */
export default function ThemeSelector({
  choice,
  onChange,
  label = 'Tema',
}: {
  choice: ThemeChoice;
  onChange: (choice: ThemeChoice) => void;
  label?: string;
}) {
  return (
    <div className="theme-selector" role="group" aria-label={label}>
      {OPTIONS.map((opt) => (
        <button
          key={opt.key}
          type="button"
          className={`theme-selector-btn ${choice === opt.key ? 'active' : ''}`}
          onClick={() => onChange(opt.key)}
          aria-pressed={choice === opt.key}
          title={`${label}: ${opt.label}`}
        >
          <opt.icon size={14} aria-hidden="true" />
          <span>{opt.label}</span>
        </button>
      ))}
    </div>
  );
}
