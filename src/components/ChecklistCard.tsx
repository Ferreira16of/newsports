import { CheckCircle2, Circle } from 'lucide-react';

export interface ChecklistStep {
  key: string;
  label: string;
  desc?: string;
  done: boolean;
  actionLabel?: string;
}

/**
 * Checklist de primeiros passos (Plane/Todoist): passos com checkbox;
 * cada passo concluído some da lista. Só aparece quando há algo a
 * concluir — o pai decide quando montar.
 */
export default function ChecklistCard({
  steps,
  onStep,
}: {
  steps: ChecklistStep[];
  onStep: (key: string) => void;
}) {
  const pending = steps.filter((s) => !s.done);
  const doneCount = steps.length - pending.length;
  if (pending.length === 0) return null;
  return (
    <section className="checklist-card" aria-label="Comece por aqui">
      <div className="checklist-head">
        <h2>Comece por aqui</h2>
        <span>
          {doneCount}/{steps.length} concluído{doneCount === 1 ? '' : 's'}
        </span>
      </div>
      <div className="checklist-progress" aria-hidden="true">
        <span style={{ width: `${(doneCount / steps.length) * 100}%` }} />
      </div>
      <ul>
        {pending.map((s) => (
          <li key={s.key}>
            <button type="button" className="checklist-step" onClick={() => onStep(s.key)}>
              <Circle size={18} aria-hidden="true" />
              <span>
                <b>{s.label}</b>
                {s.desc && <small>{s.desc}</small>}
              </span>
              {s.actionLabel && <em>{s.actionLabel}</em>}
            </button>
          </li>
        ))}
      </ul>
      {doneCount > 0 && (
        <p className="checklist-done">
          <CheckCircle2 size={14} /> {doneCount} {doneCount === 1 ? 'passo concluído' : 'passos concluídos'}
        </p>
      )}
    </section>
  );
}
