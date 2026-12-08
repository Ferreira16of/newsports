import { useEffect } from 'react';

/**
 * Garante o fundo navy escuro (#0A1E33) enquanto a view está montada.
 * Ponte até o `index.css` do trabalhador A assumir o escuro único:
 * quando a view desmonta, o estilo inline anterior é restaurado.
 * Não toca em nenhum arquivo fora da view que o importa.
 */
export function useDarkPage() {
  useEffect(() => {
    const prevBg = document.body.style.backgroundColor;
    const prevColor = document.body.style.color;
    document.body.style.backgroundColor = '#0A1E33';
    document.body.style.color = '#F7F8F8';
    return () => {
      document.body.style.backgroundColor = prevBg;
      document.body.style.color = prevColor;
    };
  }, []);
}
