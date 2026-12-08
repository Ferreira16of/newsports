import type { MatchLineups } from '../types';
import { TeamLogo } from './ui';

/**
 * Card de escalação de um time: cabeçalho com escudo (40px) + nome +
 * formação + técnico, titulares em tabela densa, banco em chips.
 *
 * Blindagem de overflow (correção c80c1820, mantida): o div do nome
 * tem min-w-0, o h3 quebra palavra com overflow-wrap: anywhere e o
 * badge de formação é shrink-0 — o nome ("FEYENOORD ROTTERDAM") não
 * pode empurrar a largura do card para além da fração do grid.
 */
export default function LineupCard({
  title,
  logo,
  side,
}: {
  title: string;
  logo?: string;
  side: MatchLineups['home'];
}) {
  return (
    <div className="lineup-card rounded-lg border border-white/10 bg-[#0C2E4E] p-5 transition-colors hover:border-[#7A73FF]/50">
      <div className="flex items-center gap-3 border-b border-white/10 pb-3">
        <TeamLogo name={title} logo={logo} size={40} />
        <div className="min-w-0 flex-1">
          <h3 className="font-sans text-base font-extrabold uppercase text-[#F7F8F8] [overflow-wrap:anywhere]">{title}</h3>
          {side.coach && <small className="text-[11px] text-[#8A8F98]">Técnico: {side.coach}</small>}
        </div>
        {side.formation && (
          <span className="inline-block shrink-0 bg-[#0A1E33] px-2 py-1 font-mono text-[11px] font-extrabold text-[#9ECBFF]">
            {side.formation}
          </span>
        )}
      </div>
      <div className="mt-4">
        <small className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#8A8F98]">Titulares</small>
        {side.starting.map((p) => (
          <div
            key={String(p.id)}
            className="flex items-center justify-between gap-2 border-b border-white/10 py-2.5 text-[13px] text-[#F7F8F8] last:border-b-0"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="w-[22px] shrink-0 font-mono font-bold text-[#8A8F98]">{p.number || '–'}</span>
              <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                {p.name} {p.captain ? '(C)' : ''}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <span className="bg-[#0A1E33] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8A8F98]">{p.position}</span>
              {p.rating ? <span className="font-mono text-[11px] font-extrabold text-[#9ECBFF]">{p.rating.toFixed(1)}</span> : null}
            </span>
          </div>
        ))}
      </div>
      {side.bench.length > 0 && (
        <div className="mt-4 border-t border-white/10 pt-3">
          <small className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#8A8F98]">Banco de reservas</small>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {side.bench.map((b) => (
              <span key={String(b.id)} className="border border-white/10 bg-[#0A1E33] px-2 py-1 text-[11px] text-[#D0D6E0]">
                {b.number ? `${b.number}. ` : ''}
                {b.name}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
