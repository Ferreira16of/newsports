/**
 * Sports Commentary & Incidents Translator (EN -> PT-BR)
 * Extracts player names and translates match incidents and play-by-play actions into natural Portuguese.
 */

export interface ParsedIncidentInfo {
  playerName?: string;
  teamName?: string;
  actionTitle: string;
  translatedText: string;
}

/**
 * Extracts player name from commentary strings like:
 * "Loïs Openda (Lyon) wins a free kick on the left wing." -> "Loïs Openda"
 * "Zech Obiero (Leyton Orient) Yellow Card at 51" -> "Zech Obiero"
 * "João Gomes (Wolverhampton) is shown the yellow card..." -> "João Gomes"
 * "Foul by Nicolás Tagliafico (Lyon)." -> "Nicolás Tagliafico"
 * "Substitution, Lyon. Alexandre Lacazette replaces Gift Orban." -> "Alexandre Lacazette"
 */
export function extractPlayerAndTeam(text?: string): { playerName?: string; teamName?: string } {
  if (!text) return {};

  // Pattern: "Player Name (Team Name) Yellow/Red Card..."
  const cardParenMatch = text.match(/^([A-Za-zÀ-ÖØ-öø-ÿ\s\.\-']+?)\s*\(([^)]+)\)\s*(?:Yellow|Red)\s*Card/i);
  if (cardParenMatch) {
    return { playerName: cardParenMatch[1].trim(), teamName: cardParenMatch[2].trim() };
  }

  // Pattern: "Player Name (Team Name) action..."
  const parenMatch = text.match(/^([A-Za-zÀ-ÖØ-öø-ÿ\s\.\-']+?)\s*\(([^)]+)\)/);
  if (parenMatch) {
    const rawPlayer = parenMatch[1].trim();
    const rawTeam = parenMatch[2].trim();
    // Exclude generic prefixes like "Substitution", "Corner", "Offside"
    if (!/^(substitution|corner|offside|goal|attempt|delay|foul|match|penalty)/i.test(rawPlayer)) {
      return { playerName: rawPlayer, teamName: rawTeam };
    }
  }

  // Pattern: "Foul by Player Name (Team Name)" or "Foul by Player Name"
  const foulMatch = text.match(/foul by\s+([A-Za-zÀ-ÖØ-öø-ÿ\s\.\-']+?)(?:\s*\(([^)]+)\)|\.|$)/i);
  if (foulMatch) {
    return { playerName: foulMatch[1].trim(), teamName: foulMatch[2]?.trim() };
  }

  // Pattern: "Substitution, Team. Player In replaces Player Out"
  const subMatch = text.match(/substitution,\s*([^.]+)\.\s*([A-Za-zÀ-ÖØ-öø-ÿ\s\.\-']+?)\s+replaces\s+([A-Za-zÀ-ÖØ-öø-ÿ\s\.\-']+)/i);
  if (subMatch) {
    return { playerName: subMatch[2].trim(), teamName: subMatch[1].trim() };
  }

  // Pattern: "Player Name is shown the yellow/red card"
  const cardMatch = text.match(/^([A-Za-zÀ-ÖØ-öø-ÿ\s\.\-']+?)\s+(?:is shown the (?:yellow|red) card|receives a (?:yellow|red) card)/i);
  if (cardMatch) {
    return { playerName: cardMatch[1].trim() };
  }

  // Pattern: "Goal! ... Player Name (Team Name)"
  const goalMatch = text.match(/goal!\s*[^.]*?\b([A-Za-zÀ-ÖØ-öø-ÿ\s\.\-']+?)\s+(?:right|left|header|scored)/i);
  if (goalMatch) {
    return { playerName: goalMatch[1].trim() };
  }

  return {};
}

/**
 * Translates match play-by-play commentary from English to natural Portuguese.
 */
export function translateCommentary(text?: string): string {
  if (!text) return '';

  let t = text;

  // Common phrase replacements (order matters: longer/specific phrases first)
  const dictionary: [RegExp, string][] = [
    // Direct Card formats from APIs: "Player (Team) Yellow Card at 51"
    [/([A-Za-zÀ-ÖØ-öø-ÿ\s\.\-']+?)\s*\(([^)]+)\)\s*Yellow Card\s*(?:at\s*\d+)?/gi, 'Cartão amarelo para $1 ($2)'],
    [/([A-Za-zÀ-ÖØ-öø-ÿ\s\.\-']+?)\s*\(([^)]+)\)\s*Red Card\s*(?:at\s*\d+)?/gi, 'Cartão vermelho para $1 ($2)'],
    [/Yellow Card at \d+/gi, 'Cartão amarelo'],
    [/Red Card at \d+/gi, 'Cartão vermelho'],
    [/Yellow Card/gi, 'Cartão amarelo'],
    [/Red Card/gi, 'Cartão vermelho'],

    // Goals & Scoring
    [/Goal!\s*/gi, 'GOL! '],
    [/scores with a right footed shot/gi, 'marca com finalização de pé direito'],
    [/scores with a left footed shot/gi, 'marca com finalização de pé esquerdo'],
    [/scores with a header/gi, 'marca de cabeça'],
    [/scores from the penalty spot/gi, 'marca em cobrança de pênalti'],
    [/penalty shootout goal/gi, 'converte a cobrança de pênalti'],
    [/own goal by/gi, 'gol contra de'],
    [/Assisted by\s+([^.]+)/gi, 'Assistência de $1'],

    // Cards with reasons
    [/is shown the yellow card for a bad foul/gi, 'recebe cartão amarelo por falta dura'],
    [/is shown the yellow card for violent conduct/gi, 'recebe cartão amarelo por conduta antidesportiva'],
    [/is shown the yellow card for dissent/gi, 'recebe cartão amarelo por reclamação'],
    [/is shown the yellow card for time wasting/gi, 'recebe cartão amarelo por cera'],
    [/is shown the yellow card/gi, 'recebe o cartão amarelo'],
    [/is shown the red card for violent conduct/gi, 'recebe cartão vermelho direto por conduta violenta'],
    [/is shown the red card/gi, 'é expulso com cartão vermelho direto'],
    [/is shown the second yellow card/gi, 'recebe o segundo cartão amarelo e é expulso'],

    // Free kicks & Fouls
    [/wins a free kick in the defensive half/gi, 'sofre falta no campo de defesa'],
    [/wins a free kick in the attacking half/gi, 'sofre falta no campo de ataque'],
    [/wins a free kick on the left wing/gi, 'sofre falta na ponta esquerda'],
    [/wins a free kick on the right wing/gi, 'sofre falta na ponta direita'],
    [/wins a free kick/gi, 'sofre uma falta'],
    [/concedes a free kick/gi, 'comete uma falta'],
    [/Foul by\s+/gi, 'Falta cometida por '],

    // Shots & Attempts
    [/Attempt missed\.\s*/gi, 'Finalização para fora. '],
    [/Attempt saved\.\s*/gi, 'Defesa do goleiro! '],
    [/Attempt blocked\.\s*/gi, 'Finalização bloqueada pela zaga. '],
    [/hits the right post/gi, 'acerta a trave direita'],
    [/hits the left post/gi, 'acerta a trave esquerda'],
    [/hits the bar/gi, 'acerta o travessão'],
    [/right footed shot from the centre of the box/gi, 'chute de pé direito do meio da grande área'],
    [/left footed shot from the centre of the box/gi, 'chute de pé esquerdo do meio da grande área'],
    [/right footed shot from outside the box/gi, 'chute de fora da área com o pé direito'],
    [/left footed shot from outside the box/gi, 'chute de fora da área com o pé esquerdo'],
    [/header from the centre of the box/gi, 'cabeceio no centro da grande área'],
    [/is high and wide to the left/gi, 'sai alta e à esquerda do gol'],
    [/is high and wide to the right/gi, 'sai alta e à direita do gol'],
    [/is high/gi, 'sai por cima do gol'],
    [/is saved in the top centre of the goal/gi, 'é defendida no alto, no centro do gol'],
    [/is saved in the bottom right corner/gi, 'é defendida no canto direito'],
    [/is saved in the bottom left corner/gi, 'é defendida no canto esquerdo'],
    [/is saved in the centre of the goal/gi, 'é defendida no centro do gol'],
    [/is saved/gi, 'é defendida pelo goleiro'],

    // Corners & Offsides
    [/Corner,\s*([^.]+)\.\s*Conceded by\s*([^.]+)/gi, 'Escanteio para o $1, cedido por $2'],
    [/Corner,\s*([^.]+)/gi, 'Escanteio para o $1'],
    [/Conceded by\s+([^.]+)/gi, 'Cedido por $1'],
    [/Offside,\s*([^.]+)\.\s*([^.]+)\s+is caught offside/gi, 'Impedimento do $1. $2 foi flagrado em posição irregular'],
    [/Offside,\s*([^.]+)/gi, 'Impedimento marcado contra o $1'],

    // Substitutions
    [/Substitution,\s*([^.]+)\.\s*([^.]+)\s+replaces\s+([^.]+)/gi, 'Substituição no $1: Entra $2, sai $3'],
    [/Substitution,\s*([^.]+)/gi, 'Substituição no $1'],

    // Penalties & VAR
    [/Penalty conceded by\s+([^.]+)\s+after a foul in the penalty area/gi, 'Pênalti cometido por $1 após falta dentro da área'],
    [/Penalty conceded by\s+([^.]+)/gi, 'Pênalti cometido por $1'],
    [/Penalty missed!\s*/gi, 'Pênalti perdido! '],
    [/Penalty saved!\s*/gi, 'Pênalti defendido! '],
    [/VAR Checking:\s*/gi, 'Revisão do VAR: '],
    [/VAR Decision:\s*/gi, 'Decisão do VAR: '],

    // Match flow & Delays
    [/First Half begins\./gi, 'Começa o primeiro tempo!'],
    [/Second Half begins\./gi, 'Começa o segundo tempo!'],
    [/First Half ends,\s*/gi, 'Fim do primeiro tempo: '],
    [/First Half ends\./gi, 'Fim do primeiro tempo.'],
    [/Second Half ends,\s*/gi, 'Fim de jogo: '],
    [/Second Half ends\./gi, 'Fim de jogo.'],
    [/Match ends,\s*/gi, 'Partida encerrada: '],
    [/Match ends\./gi, 'Partida encerrada.'],
    [/Delay over\. They are ready to continue\./gi, 'Jogo reiniciado após atendimento médico.'],
    [/Delay in match because of an injury\s+([^.]+)/gi, 'Partida paralisada para atendimento a $1'],
    [/Delay in match because of an injury/gi, 'Partida paralisada para atendimento médico.'],
    [/Hand ball by\s+/gi, 'Toque de mão de '],
    [/Missed chance\.\s*/gi, 'Chance perdida! ']
  ];

  for (const [regex, replacement] of dictionary) {
    t = t.replace(regex, replacement);
  }

  return t;
}

/**
 * Parses and returns a clean, fully localized incident object for the UI and notifications.
 */
export function getLocalizedIncident(inc: {
  type?: string;
  text?: string;
  player?: { name?: string };
  assist1?: { name?: string };
  playerIn?: { name?: string };
  playerOut?: { name?: string };
  isHome?: boolean;
}, homeTeamName: string, awayTeamName: string): ParsedIncidentInfo {
  const teamName = inc.isHome ? homeTeamName : awayTeamName;
  const rawText = inc.text || '';
  const { playerName: parsedPlayer, teamName: parsedTeam } = extractPlayerAndTeam(rawText);

  const resolvedPlayer = inc.player?.name || inc.playerIn?.name || parsedPlayer;
  const resolvedTeam = parsedTeam || teamName;

  let actionTitle = 'Lance da Partida';

  if (inc.type === 'goal' || rawText.toLowerCase().includes('goal!')) {
    actionTitle = resolvedPlayer ? `⚽ GOL de ${resolvedPlayer}` : '⚽ GOL!';
  } else if (inc.type === 'yellowCard' || rawText.toLowerCase().includes('yellow card')) {
    actionTitle = resolvedPlayer ? `🟨 Cartão Amarelo: ${resolvedPlayer}` : '🟨 Cartão Amarelo';
  } else if (inc.type === 'redCard' || inc.type === 'yellowRedCard' || rawText.toLowerCase().includes('red card')) {
    actionTitle = resolvedPlayer ? `🟥 Cartão Vermelho: ${resolvedPlayer}` : '🟥 Cartão Vermelho';
  } else if (inc.type === 'substitution' || rawText.toLowerCase().includes('substitution')) {
    actionTitle = '🔄 Substituição';
  } else if (rawText.toLowerCase().includes('corner')) {
    actionTitle = '🚩 Escanteio';
  } else if (rawText.toLowerCase().includes('offside')) {
    actionTitle = '🛑 Impedimento';
  } else if (rawText.toLowerCase().includes('foul') || rawText.toLowerCase().includes('free kick')) {
    actionTitle = resolvedPlayer ? `Falta: ${resolvedPlayer}` : 'Falta Marcada';
  } else if (rawText.toLowerCase().includes('attempt')) {
    actionTitle = resolvedPlayer ? `Finalização de ${resolvedPlayer}` : 'Finalização';
  }

  let translatedText = translateCommentary(rawText);

  // If the translated text is just "Cartão amarelo para Player (Team)" or identical to title, make it a natural sentence
  if (/^Cartão (?:amarelo|vermelho) para/i.test(translatedText)) {
    translatedText = inc.type === 'yellowCard'
      ? 'Advertido com cartão amarelo pelo árbitro.'
      : 'Expulso da partida pelo árbitro.';
  }

  return {
    playerName: resolvedPlayer,
    teamName: resolvedTeam,
    actionTitle,
    translatedText
  };
}
