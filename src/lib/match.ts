import type { Incident, LineupPlayer, Match } from '../types';

/**
 * Filtro local da faixa de lances (MatchDetailView / MatchTimeline):
 * filtra sobre os incidentes já carregados, sem recarregar nada.
 * 'period' (marcador de início/fim de período) cai em 'others' — a
 * timeline já o exclui da lista antes de agrupar por período.
 */
export type IncidentFilter = 'all' | 'goals' | 'cards' | 'substitutions' | 'others';

export function filterIncidentsByType(incidents: Incident[], filter: IncidentFilter): Incident[] {
  if (filter === 'all') return incidents;
  return incidents.filter((i) => {
    switch (filter) {
      case 'goals':
        return i.type === 'goal';
      case 'cards':
        return i.type === 'yellowCard' || i.type === 'redCard' || i.type === 'yellowRedCard';
      case 'substitutions':
        return i.type === 'substitution';
      case 'others':
        return i.type !== 'goal' && i.type !== 'yellowCard' && i.type !== 'redCard' && i.type !== 'yellowRedCard' && i.type !== 'substitution';
    }
  });
}

/** Contagem por tipo (a faixa de filtros mostra Todos (N) + cada tipo). */
export function countIncidentsByType(incidents: Incident[]): Record<IncidentFilter, number> {
  return {
    all: incidents.length,
    goals: filterIncidentsByType(incidents, 'goals').length,
    cards: filterIncidentsByType(incidents, 'cards').length,
    substitutions: filterIncidentsByType(incidents, 'substitutions').length,
    others: filterIncidentsByType(incidents, 'others').length,
  };
}

/* ------------------------------------------------------------------ */
/* Placar por período — calculado dos lances reais (item 1)            */
/* ------------------------------------------------------------------ */

/**
 * Período de um lance, pelas mesmas regras da timeline: até 45' é
 * 1º tempo; 46'–90' é 2º tempo; acima de 90' é prorrogação. O acréscimo
 * (45'+2', 90'+3') continua no período do minuto-base.
 */
export function periodOfIncident(time: number): '1º tempo' | '2º tempo' | 'Prorrogação' {
  if (time > 90) return 'Prorrogação';
  if (time > 45) return '2º tempo';
  return '1º tempo';
}

/** Gols de um lado, em ordem cronológica. */
function sortedGoals(incidents: Incident[]): Incident[] {
  return incidents
    .filter((i) => i.type === 'goal')
    .sort((a, b) => a.time - b.time || (a.addedTime ?? 0) - (b.addedTime ?? 0));
}

/**
 * A lista de gols é coerente com o placar quando a contagem de gols
 * por lado é EXATAMENTE o placar — só então dá para derivar placares
 * parciais dos lances. Com divergência (fonte incompleta, gol
 * transitório), nenhum parcial é calculado: inventar parcial seria
 * repetir o bug do "1º TEMPO · 3 x 2".
 */
export function goalsMatchScore(
  incidents: Incident[],
  homeScore: number | undefined,
  awayScore: number | undefined,
): boolean {
  if (homeScore === undefined || awayScore === undefined) return false;
  let home = 0;
  let away = 0;
  for (const g of sortedGoals(incidents)) {
    if (g.isHome) home += 1;
    else away += 1;
  }
  return home === homeScore && away === awayScore;
}

/**
 * Placar ao fim de um período, contado dos gols reais do período e
 * dos anteriores ([casa, fora]). Sem gols até ali, é [0, 0] — fato
 * derivado da lista completa, não número inventado. Só chamar quando
 * `goalsMatchScore` for verdadeiro.
 */
export function periodEndScore(
  incidents: Incident[],
  period: '1º tempo' | '2º tempo' | 'Prorrogação',
): [number, number] {
  const order = { '1º tempo': 0, '2º tempo': 1, Prorrogação: 2 } as const;
  let home = 0;
  let away = 0;
  for (const g of sortedGoals(incidents)) {
    if (order[periodOfIncident(g.time)] > order[period]) continue;
    if (g.isHome) home += 1;
    else away += 1;
  }
  return [home, away];
}

/**
 * Placar corrido gol a gol: para cada gol (cronológico), o placar
 * logo após ele ([casa, fora]). A timeline usa para o selo de cada
 * gol quando o incidente não traz `homeScore` (caso ESPN); quando
 * traz (Sofascore), o valor da fonte prevalece.
 */
export function runningScoresAfterGoals(incidents: Incident[]): Array<{ id: number | string; home: number; away: number }> {
  let home = 0;
  let away = 0;
  return sortedGoals(incidents).map((g) => {
    if (g.isHome) home += 1;
    else away += 1;
    return { id: g.id, home, away };
  });
}
/**
 * "Outros jogos da rodada" (MatchDetailView): os outros jogos do
 * mesmo dia e da mesma competição (a lista vem de `getCalendar(dia)`,
 * dado real da API), sem a partida atual, até `limit`.
 *
 * Critério é competição + data, não a string `round`: o calendário
 * agrupa por dia e a rodada nem sempre vem preenchida/consistente na
 * fonte, então filtrar por `round` esconderia jogos reais da mesma
 * rodada. Com nenhum outro jogo no dia, o resultado é `[]` — e a
 * seção some, por desenho (a view só renderiza com `length > 0`).
 */
export function selectRoundMatches(
  matches: Match[],
  currentId: string | number,
  tournamentName: string,
  limit = 3,
): Match[] {
  return matches
    .filter((m) => String(m.id) !== String(currentId) && (m.tournament?.name ?? '') === tournamentName)
    .slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Escalações — campo espelhado (§5.5 da especificação)                */
/* ------------------------------------------------------------------ */

/**
 * Formação derivada, nunca inventada: conta quantos titulares são D, M
 * e F pelas posições e devolve "4-3-3" somente quando a contagem fecha
 * 1 goleiro + 10 jogadores de linha. Com dados incompletos ou
 * posições ambíguas, devolve '' e o rótulo some (o campo continua
 * posicionado por formationPlace).
 * Verificado contra o fixture espn-summary-401915290-live.json:
 * Viking 4 D + 3 M + 3 F = "4-3-3" (o mesmo vale para o Feyenoord).
 */
export function deriveFormation(starting: LineupPlayer[]): string {
  if (!Array.isArray(starting) || starting.length !== 11) return '';
  let g = 0;
  let d = 0;
  let m = 0;
  let a = 0;
  for (const p of starting) {
    if (p.position === 'G') g += 1;
    else if (p.position === 'D') d += 1;
    else if (p.position === 'M') m += 1;
    else if (p.position === 'A') a += 1;
    else return '';
  }
  if (g !== 1 || d + m + a !== 10) return '';
  return `${d}-${m}-${a}`;
}

/**
 * URL da foto do jogador na ESPN (headshots). Só existe quando o id é
 * um id real de atleta ESPN (número). Ids sintéticos (`espn-home-0`,
 * do fixture recortado sem `athlete`) ou qualquer outro formato
 * devolvem null — nunca URL quebrada; o avatar cai para as iniciais.
 * Testado em 2026-12-08: 3/6 jogadores do Viking x Feyenoord ao vivo
 * tinham foto (200) e 3 deram 404 — por isso o <img> sempre tem
 * onError para as iniciais.
 */
export function playerPhotoUrl(athleteId: string | number | undefined | null): string | null {
  if (athleteId === undefined || athleteId === null) return null;
  const raw = String(athleteId).trim();
  if (!/^\d+$/.test(raw)) return null;
  return `https://a.espncdn.com/i/headshots/soccer/players/full/${raw}.png`;
}

/**
 * Foto de jogador Sofascore (`/api/v1/player/{id}/image`) no host de
 * imagens do próprio Sofascore (`img.sofascore.com`) — é o host que
 * as páginas de jogador do Sofascore embutem para a foto (verificado
 * 2026-12-08 nas páginas de Askildsen 954855, Daland 958915 e Ferri
 * 1196903: `[Image 0] https://img.sofascore.com/api/v1/player/<id>/
 * image`). O host `www.sofascore.com` é o host da API, atrás do
 * challenge Cloudflare que já bloqueia todos os egresses de servidor
 * (VM, Vercel, Supabase); o CDN de imagens é o caminho feito para
 * carregar foto em `<img>` no navegador do visitante.
 */
export function sofaPlayerImageUrl(playerId: string | number | undefined | null): string | null {
  if (playerId === undefined || playerId === null) return null;
  const raw = String(playerId).trim();
  if (!/^\d+$/.test(raw)) return null;
  return `https://img.sofascore.com/api/v1/player/${raw}/image`;
}

/**
 * Cadeia de fotos do jogador, em ordem de tentativa (§11.6): headshot
 * ESPN (só quando `id` é de atleta ESPN) → foto Sofascore (quando o
 * `sofaId` é conhecido, ou quando o próprio `id` já é Sofascore) →
 * iniciais (o avatar cai para as iniciais quando a lista esgota ou
 * todas as tentativas dão erro). Nunca retorna URL com id sintético.
 */
export function playerPhotoUrls(player: LineupPlayer): string[] {
  const urls: string[] = [];
  if (player.idSource === 'sofascore') {
    const sofa = sofaPlayerImageUrl(player.id);
    if (sofa) urls.push(sofa);
  } else {
    const espn = playerPhotoUrl(player.id);
    if (espn) urls.push(espn);
    const sofa = sofaPlayerImageUrl(player.sofaId);
    if (sofa && !urls.includes(sofa)) urls.push(sofa);
  }
  return urls;
}

/** Sobrenome para o campo: último token do nome completo. Sem apelido inventado. */
export function surnameOf(fullName: string): string {
  const parts = String(fullName ?? '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : '';
}

/** Iniciais para o círculo de fallback (foto ausente ou 404). */
export function playerInitials(fullName: string): string {
  const parts = String(fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export type PitchLine = 'G' | 'D' | 'M' | 'A';

export interface PitchPlayer {
  player: LineupPlayer;
  /** Posição no campo, em % do retângulo (0–100). */
  x: number;
  y: number;
  line: PitchLine;
}

/**
 * Posicionamento esquemático no campo, por `formationPlace` + posição
 * (nunca inventado: sem formationPlace em todos os titulares, não há
 * campo — o chamador usa o fallback de lista).
 *
 * Linhas (vertical): G na base, D, M, A no ataque. Dentro da linha,
 * a ordem é L → C → R pela abreviação crua (LB à esquerda, RB à
 * direita, CD-L antes de CD-R); sem abreviação, vale a ordem de
 * formationPlace. O mandante fica embaixo (atacando para cima) e o
 * visitante em cima (espelhado): `home` inverte o eixo Y.
 *
 * O campo é esquemático, não um mapa de posições reais: a coordenada
 * vertical é a linha e a horizontal é a ordem dentro da linha.
 */
export function layoutPitchPlayers(starting: LineupPlayer[], home: boolean): PitchPlayer[] | null {
  if (!Array.isArray(starting) || starting.length !== 11) return null;
  if (starting.some((p) => p.position === 'SUB')) return null;
  if (starting.some((p) => p.formationPlace === undefined || !Number.isFinite(p.formationPlace))) return null;

  const sideOf = (p: LineupPlayer): number => {
    const abbr = (p.positionAbbr ?? '').toUpperCase();
    if (/-L$/.test(abbr) || abbr === 'LB' || abbr === 'LWB' || abbr === 'LM' || abbr === 'LW' || abbr === 'LF') return -1;
    if (/-R$/.test(abbr) || abbr === 'RB' || abbr === 'RWB' || abbr === 'RM' || abbr === 'RW' || abbr === 'RF') return 1;
    return 0;
  };
  const lineOf = (p: LineupPlayer): PitchLine => p.position as PitchLine;

  const lines: Record<PitchLine, LineupPlayer[]> = { G: [], D: [], M: [], A: [] };
  for (const p of starting) lines[lineOf(p)].push(p);
  if (lines.G.length !== 1 || lines.D.length + lines.M.length + lines.A.length !== 10) return null;

  // y por linha para o time de BAIXO (mandante, atacando para cima):
  // goleiro na base (88%), ataque perto do gol adversário (20%).
  // O visitante espelha nos dois eixos (goleiro no topo, 12%).
  const yOf: Record<PitchLine, number> = { A: 20, M: 44, D: 68, G: 88 };
  const out: PitchPlayer[] = [];
  for (const line of ['G', 'D', 'M', 'A'] as PitchLine[]) {
    const group = [...lines[line]].sort((a, b) => {
      const side = sideOf(a) - sideOf(b);
      if (side !== 0) return side;
      return (a.formationPlace ?? 99) - (b.formationPlace ?? 99);
    });
    const n = group.length;
    group.forEach((p, i) => {
      // Espalha na faixa central (8%–92%) para não colar nas linhas.
      const xRaw = n === 1 ? 50 : 8 + ((i + 0.5) / n) * 84;
      const x = home ? xRaw : 100 - xRaw;
      const y = home ? yOf[line] : 100 - yOf[line];
      out.push({ player: p, x, y, line });
    });
  }
  return out;
}

/** O campo só existe quando dá para posicionar os dois times. */
export function canShowPitch(lineups: { home: { starting: LineupPlayer[] }; away: { starting: LineupPlayer[] } } | null | undefined): boolean {
  if (!lineups) return false;
  return layoutPitchPlayers(lineups.home.starting, true) !== null && layoutPitchPlayers(lineups.away.starting, false) !== null;
}

/**
 * Banco dividido por quem entrou em campo (item 1): um reserva que
 * aparece como `playerIn` numa substituição registrada ENTROU — ele
 * não pode continuar listado no banco como se não tivesse jogado
 * (caso Diarra: entrou aos 79' e seguia no banco do Feyenoord).
 * Casa por nome normalizado (o `playerIn` da fonte e o nome do
 * roster são a mesma string; o normalizado cobre acento/caixa).
 * Devolve, por lado, os que entraram (com o minuto) e os que ficaram
 * no banco. Sem incidentes de substituição, o banco volta intacto.
 */
export function splitBenchByEntered(
  players: LineupPlayer[],
  incidents: Incident[],
  isHome: boolean,
): { entered: Array<{ player: LineupPlayer; minute: number; addedTime?: number }>; unused: LineupPlayer[] } {
  const norm = (s: string) =>
    String(s ?? '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim();
  const enteredAt = new Map<string, { minute: number; addedTime?: number }>();
  for (const inc of incidents) {
    if (inc.type !== 'substitution' || inc.isHome !== isHome || !inc.playerIn?.name) continue;
    const key = norm(inc.playerIn.name);
    if (!enteredAt.has(key)) {
      enteredAt.set(key, {
        minute: inc.time,
        ...(inc.addedTime !== undefined ? { addedTime: inc.addedTime } : {}),
      });
    }
  }
  const entered: Array<{ player: LineupPlayer; minute: number; addedTime?: number }> = [];
  const unused: LineupPlayer[] = [];
  for (const p of players) {
    const at = enteredAt.get(norm(p.name));
    if (at) entered.push({ player: p, minute: at.minute, ...(at.addedTime !== undefined ? { addedTime: at.addedTime } : {}) });
    else unused.push(p);
  }
  return { entered, unused };
}

/* ------------------------------------------------------------------ */
/* Contagens e agrupamento (hub / ao vivo / calendário)                */
/* ------------------------------------------------------------------ */

export interface StatusCounts {
  live: number;
  finished: number;
  scheduled: number;
  total: number;
}

export function countByStatus(matches: Match[]): StatusCounts {
  let live = 0;
  let finished = 0;
  let scheduled = 0;
  for (const m of matches) {
    if (m.status === 'finished') finished += 1;
    else if (m.status === 'notstarted' || m.status === 'scheduled') scheduled += 1;
    else if (['inprogress', '1st_half', 'halftime', '2nd_half', 'extratime', 'penalties'].includes(m.status)) live += 1;
    else scheduled += 1;
  }
  return { live, finished, scheduled, total: matches.length };
}

export interface MatchGroup {
  /** Chave estável do grupo: id da liga quando existe, senão o nome. */
  key: string;
  name: string;
  country?: string;
  matches: Match[];
}

/**
 * Chave de agrupamento por competição: o id da liga quando existe.
 * Agrupar só por nome colapsava ligas distintas no mesmo grupo quando
 * o nome caía no fallback ('Futebol' no caminho do scoreboard ESPN —
 * item 1: "Todos" mostrava um único grupo "FUTEBOL 10/57" misturando
 * Dempo, Athletic, Benevento, Badalona e Gokulam).
 */
export function tournamentKey(m: Match): string {
  const id = String(m.tournament?.id ?? '').trim();
  if (id) return `id:${id}`;
  return `name:${m.tournament?.name || 'Outras'}`;
}

/** Agrupa por competição, ordem alfabética por país/nome. */
export function groupByTournament(matches: Match[]): MatchGroup[] {
  const groups = new Map<string, MatchGroup>();
  for (const m of matches) {
    const name = m.tournament?.name || 'Outras';
    const key = tournamentKey(m);
    const group = groups.get(key) ?? { key, name, country: m.tournament?.country, matches: [] };
    group.matches.push(m);
    groups.set(key, group);
  }
  return Array.from(groups.values()).sort((a, b) =>
    (a.country ?? '').localeCompare(b.country ?? '', 'pt-BR') || a.name.localeCompare(b.name, 'pt-BR'),
  );
}

/* ------------------------------------------------------------------ */
/* Texto de atualização por estado (item 7)                            */
/* ------------------------------------------------------------------ */

/**
 * Linha "Atualizado às …" da página do jogo, honesta por estado:
 * só o jogo AO VIVO atualiza sozinho a cada 15 s (o polling também
 * só roda ao vivo — ver MatchDetailView). Encerrado e agendado dizem
 * explicitamente que NÃO há atualização automática; prometer 15 s
 * num jogo encerrado era mentira.
 */
export function matchUpdatedLabel(m: Match, lastUpdated: string): string {
  if (m.status === 'finished') {
    return `Atualizado às ${lastUpdated} · partida encerrada, sem atualização automática`;
  }
  if (m.status === 'notstarted' || m.status === 'scheduled') {
    return `Atualizado às ${lastUpdated} · partida agendada, sem atualização automática`;
  }
  return `Atualizado às ${lastUpdated} · atualiza sozinho a cada 15 s`;
}
