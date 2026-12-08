/**
 * Logo da marca por tema (item 7): `logo-ns.svg` é branco (#FFFFFF) —
 * some no cartão claro do /entrar e na top bar/rail claros; o
 * `logo-ns-navy.svg` é navy e some no escuro. As duas variantes são
 * renderizadas e o CSS (`[data-theme="light"] .brand-logo-*`) mostra
 * só a certa — funciona antes do JS do React e acompanha a troca de
 * tema sem re-render. Sem `useTheme` aqui: o componente é usado no
 * shell, que já é quem aplica o tema.
 */
export default function BrandLogo({
  height,
  alt = 'New Sports',
  className,
}: {
  height: number;
  alt?: string;
  className?: string;
}) {
  return (
    <span className={`brand-logo ${className ?? ''}`} aria-hidden={alt === ''}>
      <img className="brand-logo-dark" src="/logo-ns.svg" alt={alt} height={height} style={{ height, width: 'auto' }} />
      <img className="brand-logo-light" src="/logo-ns-navy.svg" alt={alt} height={height} style={{ height, width: 'auto' }} />
    </span>
  );
}
