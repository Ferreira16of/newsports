import type { Incident, MatchLineups } from '../types';
import { splitBenchByEntered } from '../lib/match';
import { TeamLogo } from './ui';

/**
 * Card de escalação de um time: cabeçalho com escudo (40px) + nome +
 * formação + técnico, titulares em tabela densa, banco em chips.
 *
 * Blindagem de overflow (correção c80c1820, mantida): o div do nome
 * tem min-w-0, o h3 quebra palavra com overflow-wrap: anywhere e o
 * badge de formação é shrink-0 — o nome ("FEYENOORD ROTTERDAM") não
 * pode empurrar a largura do card para além da fração do grid.
 *
 * Banco dividido (item 1): quem entrou em campo (substituição
 * registrada) sai do banco e aparece em "Entraram em campo" com o
 * minuto — um reserva que jogou não pode continuar listado no banco
 * como se não tivesse jogado.
 */
export default function LineupCard({
  title,
  logo,
  side,
  incidents = [],
  isHome = true,
}: {
  title: string;
  logo?: string;
  side: MatchLineups['home'];
  incidents?: Incident[];
  isHome?: boolean;
}) {
  const { entered, unused } = splitBenchByEntered(side.bench, incidents, isHome);
  return (
    <div className="lineup-card rounded-lg border border-border bg-surface-blue p-5 transition-colors hover:border-accent-light/50">
      <div className="flex items-center gap-3 border-b border-border pb-3">
        <TeamLogo name={title} logo={logo} size={40} />
        <div className="min-w-0 flex-1">
          <h3 className="font-sans text-base font-extrabold uppercase text-text [overflow-wrap:anywhere]">{title}</h3>
          {side.coach && <small className="text-[11px] text-text-muted">Técnico: {side.coach}</small>}
        </div>
        {side.formation && (
          <span className="inline-block shrink-0 bg-bg-deep px-2 py-1 font-mono text-[11px] font-extrabold text-accent-label">
            {side.formation}
          </span>
        )}
      </div>
      <div className="mt-4">
        <small className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-text-muted">Titulares</small>
        {side.starting.map((p) => (
          <div
            key={String(p.id)}
            className="flex items-center justify-between gap-2 border-b border-border py-2.5 text-[13px] text-text last:border-b-0"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="w-[22px] shrink-0 font-mono font-bold text-text-muted">{p.number || '–'}</span>
              <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                {p.name} {p.captain ? '(C)' : ''}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <span className="bg-bg-deep px-1.5 py-0.5 font-mono text-[10px] font-bold text-text-muted">{p.position}</span>
              {p.rating ? <span className="font-mono text-[11px] font-extrabold text-accent-label">{p.rating.toFixed(1)}</span> : null}
            </span>
          </div>
        ))}
      </div>
      {side.bench.length > 0 && (
        <div className="mt-4 border-t border-border pt-3">
          {entered.length > 0 && (
            <>
              <small className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-text-muted">Entraram em campo</small>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {entered.map(({ player: b, minute, addedTime }) => (
                  <span key={String(b.id)} className="border border-border bg-bg-deep px-2 py-1 text-[11px] text-text-secondary">
                    {b.number ? `${b.number}. ` : ''}
                    {b.name} · {minute}'{addedTime ? `+${addedTime}` : ''}
                  </span>
                ))}
              </div>
            </>
          )}
          {unused.length > 0 && (
            <>
              <small className={`${entered.length > 0 ? 'mt-3 ' : ''}block text-[10px] font-extrabold uppercase tracking-[0.1em] text-text-muted`}>Banco de reservas</small>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {unused.map((b) => (
                  <span key={String(b.id)} className="border border-border bg-bg-deep px-2 py-1 text-[11px] text-text-secondary">
                    {b.number ? `${b.number}. ` : ''}
                    {b.name}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
