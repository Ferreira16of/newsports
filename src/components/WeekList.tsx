import { dateGroupLabel, todayStr } from '../lib/format';

/**
 * "Sua semana" como lista hierárquica de 7 dias (§2.4, Wrike): cada
 * linha tem o rótulo do dia à esquerda ("Hoje, 08 dez" / "Qua, 09 dez"),
 * a contagem em mono à direita ("57 jogos") e o ponto de ao vivo quando
 * houver; o dia de hoje tem o rótulo em negrito e a contagem em acento.
 * Sem jogos na semana, mostra o estado vazio honesto.
 */
export default function WeekList({
  days,
  onSelect,
}: {
  days: Array<{ date: string; count?: number; hasLive?: boolean }>;
  onSelect: (date: string) => void;
}) {
  const total = days.reduce((acc, d) => acc + (d.count ?? 0), 0);
  if (days.length === 0) {
    return <p className="widget-empty">Nenhum jogo nos próximos 7 dias.</p>;
  }
  return (
    <ul className="week-list">
      {days.map((d) => {
        const label = dateGroupLabel(d.date);
        const isToday = d.date === todayStr();
        return (
          <li key={d.date}>
            <button type="button" className="week-list-btn" onClick={() => onSelect(d.date)}>
              <span className={`week-day ${isToday ? 'today' : ''}`}>{label}</span>
              {d.hasLive && <span className="week-live" aria-label="Jogos ao vivo neste dia" />}
              <span className={`week-count ${isToday ? 'today' : ''}`}>
                {d.count === undefined ? '—' : `${d.count} ${d.count === 1 ? 'jogo' : 'jogos'}`}
              </span>
            </button>
          </li>
        );
      })}
      {total === 0 && <li className="widget-empty" style={{ padding: '10px 0' }}>Sem jogos nesta semana.</li>}
    </ul>
  );
}
