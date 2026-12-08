/**
 * Trilho esquerdo do editor admin (Hygraph): lista de campos com o
 * ativo; no mobile vira chips roláveis. Clicar rola até o campo.
 */
export interface EditorField {
  id: string;
  label: string;
  required?: boolean;
}

export default function EditorRail({
  fields,
  active,
  onSelect,
}: {
  fields: EditorField[];
  active: string;
  onSelect: (id: string) => void;
}) {
  return (
    <nav className="editor-rail" aria-label="Campos da matéria">
      {fields.map((f) => (
        <button
          key={f.id}
          type="button"
          className={`editor-rail-item ${active === f.id ? 'active' : ''}`}
          onClick={() => onSelect(f.id)}
          aria-current={active === f.id ? 'true' : undefined}
        >
          {f.label}
          {f.required && <span className="required-badge">Obrigatório</span>}
        </button>
      ))}
    </nav>
  );
}
