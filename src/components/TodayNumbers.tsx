/**
 * "Hoje em números" (§2.5, Wrike): 3 cartões de número grande lado a
 * lado (ao vivo agora / jogos hoje / times seguidos com jogo hoje).
 * Sem dado, o cartão mostra "—" (nunca 0 inventado — 0 real de jogos
 * ao vivo é dado real e aparece como 0).
 */
export default function TodayNumbers({
  liveNow,
  todayTotal,
  followedToday,
}: {
  liveNow?: number;
  todayTotal?: number;
  followedToday?: number;
}) {
  const cards: Array<{ value?: number; label: string; live?: boolean }> = [
    { value: liveNow, label: 'Ao vivo agora', live: true },
    { value: todayTotal, label: 'Jogos hoje' },
    { value: followedToday, label: 'Dos seus times hoje' },
  ];
  return (
    <div className="today-numbers" role="group" aria-label="Hoje em números">
      {cards.map((c) => (
        <div key={c.label} className="today-number">
          <b className={c.live && c.value !== undefined && c.value > 0 ? 'live' : ''}>
            {c.value === undefined ? '—' : c.value}
          </b>
          <small>{c.label}</small>
        </div>
      ))}
    </div>
  );
}
