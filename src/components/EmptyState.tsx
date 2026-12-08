import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

/**
 * Estado vazio / indisponível no escuro azul NS (padrão Linear:
 * explicação curta + primeira ação). Versão local das views do
 * trabalhador B — não depende das classes globais de `ui.tsx`.
 */
export default function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-white/15 bg-[#0D1738] px-6 py-10 text-center">
      <span
        className="mb-1 grid h-11 w-11 place-items-center rounded-full border border-white/15 text-[#7A73FF]"
        aria-hidden="true"
      >
        <Inbox size={20} />
      </span>
      <span className="font-mono text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#8A8F98]">
        New Sports
      </span>
      <h3 className="font-sans text-lg font-extrabold text-[#F7F8F8]">{title}</h3>
      <p className="max-w-[46ch] text-[13px] leading-relaxed text-[#D0D6E0]">{children}</p>
      {action ? <div className="mt-3 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}
