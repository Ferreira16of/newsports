import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { Match } from '../types';
import { isFinished, isLive, isScheduled } from '../lib/format';

export type LiveStatusFilter = 'live' | 'finished' | 'upcoming';

/**
 * Sheet de filtros do Ao Vivo no mobile (§3.3, Airbnb): segmented Ao
 * vivo / Encerrados / Próximos + lista de competições com contagem +
 * rodapé "Limpar" + primário "Mostrar N jogos" (N calculado ao vivo
 * com as escolhas do sheet). No desktop, os mesmos filtros vivem no
 * rail esquerdo + chips — o sheet é só mobile.
 */
export default function FilterSheet({
  open,
  onClose,
  status,
  onStatusChange,
  league,
  onLeagueChange,
  tournaments,
  matches,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  status: LiveStatusFilter | 'all';
  onStatusChange: (status: LiveStatusFilter | 'all') => void;
  league: string;
  onLeagueChange: (league: string) => void;
  tournaments: Array<[string, number]>;
  matches: Match[];
  onApply: () => void;
}) {
  // Estado local: só aplica ao tocar em "Mostrar N jogos".
  const [localStatus, setLocalStatus] = useState(status);
  const [localLeague, setLocalLeague] = useState(league);

  useEffect(() => {
    if (open) {
      setLocalStatus(status);
      setLocalLeague(league);
    }
  }, [open, status, league]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const previewCount = useMemo(() => {
    return matches.filter((m) => {
      const okLeague = localLeague === 'TODAS' || (m.tournament?.name || 'Outras') === localLeague;
      const okStatus =
        localStatus === 'all' ||
        (localStatus === 'live' && isLive(m)) ||
        (localStatus === 'finished' && isFinished(m)) ||
        (localStatus === 'upcoming' && isScheduled(m));
      return okLeague && okStatus;
    }).length;
  }, [matches, localStatus, localLeague]);

  if (!open) return null;

  const statuses: Array<{ key: LiveStatusFilter | 'all'; label: string }> = [
    { key: 'all', label: 'Todos' },
    { key: 'live', label: 'Ao vivo' },
    { key: 'finished', label: 'Encerrados' },
    { key: 'upcoming', label: 'Próximos' },
  ];

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="filter-sheet" role="dialog" aria-label="Filtros do Ao Vivo">
        <div className="sheet-head">
          <h2>Filtros</h2>
          <button type="button" className="match-panel-close" onClick={onClose} aria-label="Fechar filtros">
            <X size={17} />
          </button>
        </div>
        <div className="sheet-body">
          <div className="filter-sheet-section">
            <h3>Estado</h3>
            <div className="segmented" role="group" aria-label="Filtrar por estado">
              {statuses.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  className={`segmented-btn ${localStatus === s.key ? 'active' : ''}`}
                  onClick={() => setLocalStatus(s.key)}
                  aria-pressed={localStatus === s.key}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-sheet-section">
            <h3>Competição</h3>
            <button
              type="button"
              className={`filter-sheet-comp ${localLeague === 'TODAS' ? 'active' : ''}`}
              onClick={() => setLocalLeague('TODAS')}
            >
              Todas as partidas
              <b>{tournaments.reduce((acc, [, c]) => acc + c, 0)}</b>
            </button>
            {tournaments.map(([name, count]) => (
              <button
                key={name}
                type="button"
                className={`filter-sheet-comp ${localLeague === name ? 'active' : ''}`}
                onClick={() => setLocalLeague(name)}
              >
                {name}
                <b>{count}</b>
              </button>
            ))}
          </div>
        </div>
        <div className="sheet-foot">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setLocalStatus('all');
              setLocalLeague('TODAS');
            }}
          >
            Limpar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onStatusChange(localStatus);
              onLeagueChange(localLeague);
              onApply();
              onClose();
            }}
          >
            Mostrar {previewCount} {previewCount === 1 ? 'jogo' : 'jogos'}
          </button>
        </div>
      </aside>
    </>
  );
}
