import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';

/** Cabeçalho de widget/seção do novo sistema (substitui SectionHeading). */
export default function WidgetHeading({
  eyebrow,
  title,
  linkHref,
  linkLabel,
}: {
  eyebrow: string;
  title: ReactNode;
  linkHref?: string;
  linkLabel?: string;
}) {
  return (
    <div className="widget-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {linkHref && linkLabel && (
        <a className="text-link" href={linkHref}>
          {linkLabel} <ArrowRight size={14} />
        </a>
      )}
    </div>
  );
}
