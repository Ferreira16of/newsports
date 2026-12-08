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

/** Foto de jogador Sofascore (`/api/v1/player/{id}/image`). */
export function sofaPlayerImageUrl(playerId: string | number | undefined | null): string | null {
  if (playerId === undefined || playerId === null) return null;
  const raw = String(playerId).trim();
  if (!/^\d+$/.test(raw)) return null;
  return `https://www.sofascore.com/api/v1/player/${raw}/image`;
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
  name: string;
  country?: string;
  matches: Match[];
}

/** Agrupa por competição, ordem alfabética por país/nome. */
export function groupByTournament(matches: Match[]): MatchGroup[] {
  const groups = new Map<string, MatchGroup>();
  for (const m of matches) {
    const name = m.tournament?.name || 'Outras';
    const group = groups.get(name) ?? { name, country: m.tournament?.country, matches: [] };
    group.matches.push(m);
    groups.set(name, group);
  }
  return Array.from(groups.values()).sort((a, b) =>
    (a.country ?? '').localeCompare(b.country ?? '', 'pt-BR') || a.name.localeCompare(b.name, 'pt-BR'),
  );
}
