import { TeamLogo } from './ui';

/**
 * Linha de time com escudo, nome, estado, selo HOJE e switch de
 * seguir (não chip em grade).
 */
export default function TeamFollowRow({
  name,
  logo,
  state,
  followed,
  onToggle,
}: {
  name: string;
  logo?: string;
  state?: string;
  followed: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="team-follow-row">
      <TeamLogo name={name} logo={logo} size={32} />
      <span className="team-follow-name">
        <b>{name}</b>
        {state && <small>{state}</small>}
      </span>
      {state === 'HOJE' && <span className="team-follow-today">Hoje</span>}
      <button
        type="button"
        role="switch"
        aria-checked={followed}
        aria-label={followed ? `Deixar de seguir ${name}` : `Seguir ${name}`}
        className={`switch ${followed ? 'on' : ''}`}
        onClick={onToggle}
      >
        <span aria-hidden="true" />
      </button>
    </div>
  );
}
