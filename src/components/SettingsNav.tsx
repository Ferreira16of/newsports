import { Bell, Heart, Activity } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type SettingsSection = 'teams' | 'alerts' | 'activity';

export const SETTINGS_SECTIONS: Array<{ key: SettingsSection; label: string; icon: LucideIcon }> = [
  { key: 'teams', label: 'Seus times', icon: Heart },
  { key: 'alerts', label: 'Alertas', icon: Bell },
  { key: 'activity', label: 'Atividade', icon: Activity },
];

/**
 * Nav própria da página de configurações (Fibery): no desktop, nav
 * vertical à esquerda com grupos; no mobile, as abas usam o mesmo
 * estado (o mesmo componente rende as duas variantes).
 */
export default function SettingsNav({
  active,
  onChange,
}: {
  active: SettingsSection;
  onChange: (section: SettingsSection) => void;
}) {
  return (
    <>
      <nav className="settings-nav" aria-label="Seções de Meus times">
        <a className="settings-nav-back" href="/">
          ‹ New Sports
        </a>
        <b className="settings-nav-title">Meus times</b>
        <div className="settings-nav-group">
          <span>Configurações</span>
          {SETTINGS_SECTIONS.map((s) => (
            <button
              key={s.key}
              type="button"
              className={`settings-nav-item ${active === s.key ? 'active' : ''}`}
              onClick={() => onChange(s.key)}
              aria-current={active === s.key ? 'page' : undefined}
            >
              <s.icon size={15} /> {s.label}
            </button>
          ))}
        </div>
      </nav>
      <div className="settings-tabs" role="tablist" aria-label="Seções de Meus times">
        {SETTINGS_SECTIONS.map((s) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={active === s.key}
            className={`settings-tab ${active === s.key ? 'active' : ''}`}
            onClick={() => onChange(s.key)}
          >
            <s.icon size={14} /> {s.label}
          </button>
        ))}
      </div>
    </>
  );
}
