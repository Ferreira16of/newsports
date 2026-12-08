import { useEffect, useRef, useState } from 'react';
import { Search, Trophy, X } from 'lucide-react';
import type { Article, Match } from '../types';
import { getArticles } from '../lib/api';
import { navigate } from '../lib/router';

/** Abre a paleta de comando de qualquer lugar (top bar, toolbar, ⌘K). */
export function openSearchPalette(): void {
  window.dispatchEvent(new Event('ns:open-search'));
}

/**
 * Paleta de comando (⌘K, motion beautifului-search, 200ms): busca em
 * notícias (API), times e ligas (jogos ao vivo carregados); resultados
 * ao vivo; Enter vai para /noticias?search=.
 */
export default function SearchPalette({
  open,
  onClose,
  live,
}: {
  open: boolean;
  onClose: () => void;
  live: Match[];
}) {
  const [query, setQuery] = useState('');
  const [articles, setArticles] = useState<Article[]>([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setArticles([]);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open ]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setArticles([]);
      return;
    }
    setSearching(true);
    const timer = window.setTimeout(() => {
      getArticles({ search: q })
        .then((list) => setArticles(list.slice(0, 6)))
        .catch(() => setArticles([]))
        .finally(() => setSearching(false));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matches = q
    ? live.filter(
        (m) =>
          (m.homeTeam?.name ?? '').toLowerCase().includes(q) ||
          (m.awayTeam?.name ?? '').toLowerCase().includes(q) ||
          (m.tournament?.name ?? '').toLowerCase().includes(q),
      ).slice(0, 4)
    : [];

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <div className="search-palette-overlay" role="dialog" aria-modal="true" aria-label="Buscar" onClick={onClose}>
      <div className="search-palette" onClick={(e) => e.stopPropagation()}>
        <div className="search-palette-input">
          <Search size={17} aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar notícia, time ou liga"
            aria-label="Buscar notícia, time ou liga"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) go(`/noticias?search=${encodeURIComponent(query.trim())}`);
            }}
          />
          <button type="button" className="search-palette-close" onClick={onClose} aria-label="Fechar busca">
            <X size={16} />
          </button>
        </div>

        <div className="search-palette-results">
          {query.trim() === '' ? (
            <p className="search-palette-hint">
              Digite para buscar matérias, times e ligas. <kbd>⌘K</kbd> abre a busca em qualquer página.
            </p>
          ) : (
            <>
              {searching && <p className="search-palette-hint">Buscando…</p>}
              {!searching && articles.length === 0 && matches.length === 0 && (
                <p className="search-palette-hint">
                  Nada encontrado para “{query.trim()}”.{' '}
                  <button type="button" className="text-link" onClick={() => go(`/noticias?search=${encodeURIComponent(query.trim())}`)}>
                    Buscar nas notícias →
                  </button>
                </p>
              )}
              {matches.length > 0 && (
                <div className="search-palette-group">
                  <span>Ao vivo</span>
                  {matches.map((m) => (
                    <button key={String(m.id)} type="button" onClick={() => go(`/jogo/${encodeURIComponent(String(m.id))}`)}>
                      <Trophy size={14} />
                      <span>
                        {m.homeTeam?.name} x {m.awayTeam?.name}
                      </span>
                      <small>{m.tournament?.name}</small>
                    </button>
                  ))}
                </div>
              )}
              {articles.length > 0 && (
                <div className="search-palette-group">
                  <span>Notícias</span>
                  {articles.map((a) => (
                    <button key={a.id} type="button" onClick={() => go(`/noticias/${encodeURIComponent(a.slug)}`)}>
                      <span>{a.title}</span>
                      <small>{a.category}</small>
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="search-palette-all"
                onClick={() => go(`/noticias?search=${encodeURIComponent(query.trim())}`)}
              >
                Ver todos os resultados para “{query.trim()}” →
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
