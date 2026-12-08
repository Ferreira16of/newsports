export interface Team {
  id: number | string;
  name: string;
  shortName?: string;
  logo?: string;
  country?: string;
}

export interface Tournament {
  id: number | string;
  name: string;
  slug?: string;
  categoryName?: string;
  country?: string;
  logo?: string;
}

export type MatchStatusType = 
  | 'notstarted'
  | 'scheduled'
  | 'inprogress'
  | '1st_half'
  | 'halftime'
  | '2nd_half'
  | 'extratime'
  | 'penalties'
  | 'finished'
  | 'postponed'
  | 'canceled';

export interface MatchScore {
  current?: number;
  display?: number;
  period1?: number;
  period2?: number;
  extraTime?: number;
  penalties?: number;
}

export interface Incident {
  id: number | string;
  type: 'goal' | 'yellowCard' | 'redCard' | 'yellowRedCard' | 'substitution' | 'var' | 'period' | 'penaltyMissed';
  time: number;
  addedTime?: number;
  isHome: boolean;
  player?: {
    id?: number | string;
    name: string;
    shortName?: string;
  };
  assist1?: {
    id?: number | string;
    name: string;
  };
  playerIn?: {
    id?: number | string;
    name: string;
  };
  playerOut?: {
    id?: number | string;
    name: string;
  };
  homeScore?: number;
  awayScore?: number;
  reason?: string;
  text?: string;
}

export interface MatchStats {
  possession: [number, number]; // [home%, away%]
  shotsTotal: [number, number];
  shotsOnTarget: [number, number];
  corners: [number, number];
  fouls: [number, number];
  yellowCards: [number, number];
  redCards: [number, number];
  // A ESPN não fornece "grandes chances": quando a fonte não tem o dado,
  // o campo fica ausente (nunca [0, 0] inventado) e o frontend omite a linha.
  bigChances?: [number, number];
  passes: [number, number];
  passAccuracy: [number, number];
}

export interface LineupPlayer {
  id: number | string;
  name: string;
  number: number;
  // 'SUB' = reserva cuja posição a fonte não informa (ESPN marca todo o
  // banco como SUB). Titulares sempre têm posição real (G/D/M/A).
  position: 'G' | 'D' | 'M' | 'A' | 'SUB';
  rating?: number;
  captain?: boolean;
  // Id Sofascore do jogador, quando conhecido (casamento por nome +
  // número com o lineups Sofascore, ou lineups vindos do Sofascore):
  // alimenta a segunda tentativa da cadeia de foto (ESPN → Sofascore
  // → iniciais). `idSource` diz de qual namespace vem `id` — um id
  // Sofascore NÃO é um id de atleta ESPN (não vira headshot ESPN).
  sofaId?: number;
  idSource?: 'espn' | 'sofascore';
  // Passados adiante do summary ESPN (parseEspnLineups) para o campo
  // de escalações: formationPlace (1–11, ordem no campo) e a
  // abreviação crua da posição ("CD-L", "LB", "RM"...) para espelhar
  // esquerda/direita dentro da linha. Ausentes quando a fonte não
  // traz (ex.: fixture recortado, formato Sofascore) — o campo cai
  // para o fallback de lista.
  formationPlace?: number;
  positionAbbr?: string;
}

export interface MatchLineups {
  home: {
    formation: string;
    starting: LineupPlayer[];
    bench: LineupPlayer[];
    coach?: string;
  };
  away: {
    formation: string;
    starting: LineupPlayer[];
    bench: LineupPlayer[];
    coach?: string;
  };
}

export interface Match {
  id: number | string;
  externalId: number | string;
  tournament: Tournament;
  round?: string;
  status: MatchStatusType;
  statusText: string;
  startTimestamp: number; // Unix timestamp in seconds or ms
  minute?: number | string;
  homeTeam: Team;
  awayTeam: Team;
  homeScore: MatchScore;
  awayScore: MatchScore;
  lastGoalTeam?: 'home' | 'away' | null;
  lastGoalTimestamp?: number;
  incidents?: Incident[];
  stats?: MatchStats;
  lineups?: MatchLineups;
  venue?: string;
  hasLineups?: boolean;
  hasStats?: boolean;
  isFollowed?: boolean;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  content: string;
  coverImage: string;
  author: {
    name: string;
    role: string;
    avatar: string;
  };
  category: 'Futebol Brasileiro' | 'Internacional' | 'Mercado da Bola' | 'Champions League' | 'Libertadores' | 'Seleção' | 'Geral';
  tags: string[];
  publishedAt: string; // ISO date string
  featured?: boolean;
  views?: number;
  readingTime?: number; // in minutes
  relatedMatchId?: number | string;
}

export interface QuickNote {
  id: string;
  text: string;
  category: 'MERCADO DA BOLA' | 'URGENTE' | 'ESCALAÇÃO' | 'BASTIDORES' | 'SELEÇÃO' | 'INTERNACIONAL';
  imageUrl?: string;
  authorName: string;
  publishedAt: string; // ISO date
  linkUrl?: string;
}

export type NotificationType = 'GOAL' | 'CARD' | 'MATCH_START' | 'MATCH_END' | 'NEW_ARTICLE' | 'QUICK_NOTE' | 'SYSTEM';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: number;
  matchId?: number | string;
  articleSlug?: string;
  imageUrl?: string;
  homeTeam?: string;
  awayTeam?: string;
  score?: string;
  minute?: string | number;
  read?: boolean;
}

export interface UserNotificationPreferences {
  enabled: boolean;
  goals: boolean;
  cards: boolean;
  matchStartEnd: boolean;
  articles: boolean;
  quickNotes: boolean;
  sound: boolean;
}
