// New Sports — testes das funções do redesign v2 (§5.5 campo de
// escalações, §2 hub): formação derivada, foto ESPN, posicionamento
// no campo espelhado, contagens e agrupamento por competição.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { LineupPlayer } from '../types.js';
import type { Match } from '../types.js';
import {
  canShowPitch,
  countByStatus,
  deriveFormation,
  goalsMatchScore,
  groupByTournament,
  matchUpdatedLabel,
  layoutPitchPlayers,
  periodEndScore,
  periodOfIncident,
  playerInitials,
  playerPhotoUrl,
  playerPhotoUrls,
  runningScoresAfterGoals,
  sofaPlayerImageUrl,
  splitBenchByEntered,
  surnameOf,
} from './match.js';

/** 11 titulares no formato do fixture ESPN (formationPlace 1–11). */
function eleven(): LineupPlayer[] {
  const mk = (id: string, name: string, position: LineupPlayer['position'], formationPlace: number, positionAbbr: string): LineupPlayer => ({
    id,
    name,
    number: formationPlace,
    position,
    formationPlace,
    positionAbbr,
  });
  return [
    mk('1', 'Goleiro Silva', 'G', 1, 'G'),
    mk('2', 'Lateral Esquerdo', 'D', 2, 'LB'),
    mk('3', 'Zagueiro Central', 'D', 3, 'CD-L'),
    mk('4', 'Zagueiro Direito', 'D', 4, 'CD-R'),
    mk('5', 'Lateral Direito', 'D', 5, 'RB'),
    mk('6', 'Meio Esquerdo', 'M', 6, 'LM'),
    mk('7', 'Meio Central', 'M', 7, 'CM'),
    mk('8', 'Meio Direito', 'M', 8, 'RM'),
    mk('9', 'Atacante Esquerdo', 'A', 9, 'LF'),
    mk('10', 'Centroavante', 'A', 10, 'F'),
    mk('11', 'Atacante Direito', 'A', 11, 'RF'),
  ];
}

describe('deriveFormation — formação derivada, nunca inventada', () => {
  it('4 D + 3 M + 3 F = "4-3-3" (mesma contagem do fixture Viking x Feyenoord)', () => {
    assert.equal(deriveFormation(eleven()), '4-3-3');
  });
  it('sem 11 titulares não deriva nada', () => {
    assert.equal(deriveFormation(eleven().slice(0, 10)), '');
    assert.equal(deriveFormation([]), '');
  });
  it('sem goleiro ou com posição desconhecida não deriva nada', () => {
    const noGk = eleven().map((p) => (p.position === 'G' ? { ...p, position: 'D' as const } : p));
    assert.equal(deriveFormation(noGk), '');
    const unknown = eleven().map((p) => (p.formationPlace === 2 ? { ...p, position: 'X' as LineupPlayer['position'] } : p));
    assert.equal(deriveFormation(unknown), '');
  });
});

describe('playerPhotoUrl — foto ESPN só com id real de atleta', () => {
  it('id numérico gera a URL do headshot', () => {
    assert.equal(
      playerPhotoUrl('180047'),
      'https://a.espncdn.com/i/headshots/soccer/players/full/180047.png',
    );
    assert.equal(
      playerPhotoUrl(180047),
      'https://a.espncdn.com/i/headshots/soccer/players/full/180047.png',
    );
  });
  it('id sintético do fixture (espn-home-0) e vazio devolvem null', () => {
    assert.equal(playerPhotoUrl('espn-home-0'), null);
    assert.equal(playerPhotoUrl(undefined), null);
    assert.equal(playerPhotoUrl(null), null);
    assert.equal(playerPhotoUrl('abc'), null);
  });
});

describe('surnameOf / playerInitials', () => {
  it('sobrenome é o último token; iniciais são primeira + última letra', () => {
    assert.equal(surnameOf('Thomas Strakosha'), 'Strakosha');
    assert.equal(surnameOf('Neymar'), 'Neymar');
    assert.equal(playerInitials('Thomas Strakosha'), 'TS');
    assert.equal(playerInitials('Neymar'), 'NE');
    assert.equal(playerInitials(''), '?');
  });
});

describe('layoutPitchPlayers — campo espelhado', () => {
  it('posiciona os 11: mandante embaixo (G em 88%, A em 20%), visitante em cima (G em 12%, A em 80%)', () => {
    const home = layoutPitchPlayers(eleven(), true);
    const away = layoutPitchPlayers(eleven(), false);
    assert.ok(home && away);
    assert.equal(home.length, 11);
    const gkHome = home.find((p) => p.line === 'G');
    const atkHome = home.filter((p) => p.line === 'A');
    assert.equal(gkHome?.y, 88);
    assert.ok(atkHome.every((p) => p.y === 20));
    const gkAway = away.find((p) => p.line === 'G');
    const atkAway = away.filter((p) => p.line === 'A');
    assert.equal(gkAway?.y, 12);
    assert.ok(atkAway.every((p) => p.y === 80));
  });
  it('espelha o eixo X: LB do mandante à esquerda, LB do visitante à direita', () => {
    const home = layoutPitchPlayers(eleven(), true)!;
    const away = layoutPitchPlayers(eleven(), false)!;
    const lbHome = home.find((p) => p.player.positionAbbr === 'LB');
    const rbHome = home.find((p) => p.player.positionAbbr === 'RB');
    const lbAway = away.find((p) => p.player.positionAbbr === 'LB');
    const rbAway = away.find((p) => p.player.positionAbbr === 'RB');
    assert.ok(lbHome && rbHome && lbAway && rbAway);
    assert.ok(lbHome.x < rbHome.x);
    assert.ok(lbAway.x > rbAway.x);
  });
  it('sem formationPlace em todos os titulares, ou com SUB no starting, não há campo', () => {
    const missing = eleven().map((p) => (p.formationPlace === 5 ? { ...p, formationPlace: undefined } : p));
    assert.equal(layoutPitchPlayers(missing, true), null);
    const withSub = eleven().map((p) => (p.formationPlace === 11 ? { ...p, position: 'SUB' as const } : p));
    assert.equal(layoutPitchPlayers(withSub, true), null);
    assert.equal(layoutPitchPlayers(eleven().slice(0, 10), true), null);
  });
});

describe('canShowPitch', () => {
  it('só existe com os dois times posicionáveis', () => {
    const lineups = { home: { starting: eleven() }, away: { starting: eleven() } };
    assert.equal(canShowPitch(lineups), true);
    assert.equal(canShowPitch({ home: { starting: eleven() }, away: { starting: eleven().slice(0, 10) } }), false);
    assert.equal(canShowPitch(null), false);
    assert.equal(canShowPitch(undefined), false);
  });
});

describe('countByStatus / groupByTournament', () => {
  const mkMatch = (id: string, status: Match['status'], tournament = 'Brasileirão', tournamentId = tournament): Match => ({
    id,
    externalId: id,
    tournament: { id: tournamentId, name: tournament, country: 'Brasil' },
    status,
    statusText: status,
    startTimestamp: 1796751900,
    homeTeam: { id: '1', name: 'Time A', shortName: 'TA' },
    awayTeam: { id: '2', name: 'Time B', shortName: 'TB' },
    homeScore: {},
    awayScore: {},
  });

  it('conta ao vivo / encerrados / agendados sem inventar', () => {
    const counts = countByStatus([
      mkMatch('1', 'inprogress'),
      mkMatch('2', 'finished'),
      mkMatch('3', 'notstarted'),
      mkMatch('4', 'halftime'),
    ]);
    assert.deepEqual(counts, { live: 2, finished: 1, scheduled: 1, total: 4 });
  });

  it('agrupa por competição e ordena por país/nome', () => {
    const groups = groupByTournament([
      mkMatch('1', 'finished', 'Champions League'),
      mkMatch('2', 'finished', 'Brasileirão'),
      mkMatch('3', 'finished', 'Brasileirão'),
    ]);
    assert.equal(groups.length, 2);
    assert.equal(groups[0].name, 'Brasileirão');
    assert.equal(groups[0].matches.length, 2);
    assert.equal(groups[1].name, 'Champions League');
  });

  it('item 1: mesmo nome de fallback, ids de liga diferentes NÃO colapsam num grupo só', () => {
    // Caso real do scoreboard ESPN: sem o resolvedor, todas as ligas
    // caíam no nome 'Futebol' e "Todos" mostrava um único grupo
    // "FUTEBOL 10/57" misturando Dempo, Athletic e Benevento.
    const groups = groupByTournament([
      mkMatch('1', 'finished', 'Futebol', '775'),
      mkMatch('2', 'finished', 'Futebol', '650'),
      mkMatch('3', 'finished', 'Futebol', '775'),
    ]);
    assert.equal(groups.length, 2);
    assert.equal(groups.find((g) => g.key === 'id:775')?.matches.length, 2);
    assert.equal(groups.find((g) => g.key === 'id:650')?.matches.length, 1);
  });

  it('item 1: sem id de liga, o nome continua sendo a chave (não quebra ligas sem id)', () => {
    const noId = (id: string, tournament: string): Match => ({
      ...mkMatch(id, 'finished', tournament),
      tournament: { id: '', name: tournament },
    });
    const groups = groupByTournament([noId('1', 'Brasileirão'), noId('2', 'Champions League')]);
    assert.equal(groups.length, 2);
  });
});

describe('playerPhotoUrls — cadeia ESPN → Sofascore → iniciais (§11.6)', () => {
  // Ids REAIS do Viking x Feyenoord (produção 2026-12-08): Østbø é
  // 149479 na ESPN (headshot 404 — Viking 23/23) e 35769 no Sofascore
  // (foto existe: /player/35769/image devolve 200 binário). A rodada 2
  // usava 149479 como sofaId — id do namespace errado.
  it('jogador ESPN com sofaId: headshot ESPN primeiro, foto Sofascore depois', () => {
    const urls = playerPhotoUrls({ id: '149479', name: 'Arild Østbø', number: 1, position: 'G', sofaId: 35769 });
    assert.equal(urls.length, 2);
    assert.ok(urls[0].includes('a.espncdn.com/i/headshots/soccer/players/full/149479.png'));
    assert.ok(urls[1].includes('img.sofascore.com/api/v1/player/35769/image'));
  });
  it('jogador ESPN sem sofaId: só o headshot; jogador Sofascore: só a foto Sofascore', () => {
    const espn = playerPhotoUrls({ id: '180047', name: 'Jogador', number: 1, position: 'G' });
    assert.equal(espn.length, 1);
    assert.ok(espn[0].includes('a.espncdn.com'));
    const sofa = playerPhotoUrls({ id: 35769, name: 'Arild Østbø', number: 1, position: 'G', idSource: 'sofascore', sofaId: 35769 });
    assert.equal(sofa.length, 1);
    assert.ok(sofa[0].includes('img.sofascore.com/api/v1/player/35769/image'));
  });
  it('id sintético não vira URL em nenhuma fonte', () => {
    assert.deepEqual(playerPhotoUrls({ id: 'espn-home-0', name: 'Jogador', number: 0, position: 'SUB' }), []);
    assert.equal(sofaPlayerImageUrl('abc'), null);
    assert.equal(sofaPlayerImageUrl(undefined), null);
  });
});

describe('matchUpdatedLabel — texto honesto por estado (item 7)', () => {
  const mk = (status: Match['status']): Match => ({
    id: '1',
    externalId: '1',
    tournament: { id: '1', name: 'Futebol' },
    status,
    statusText: status,
    startTimestamp: 1796749200,
    homeTeam: { id: '1', name: 'Time A' },
    awayTeam: { id: '2', name: 'Time B' },
    homeScore: { current: 0 },
    awayScore: { current: 0 },
    incidents: [],
  });
  it('ao vivo promete atualização a cada 15 s', () => {
    assert.equal(matchUpdatedLabel(mk('inprogress'), '10:00:00'), 'Atualizado às 10:00:00 · atualiza sozinho a cada 15 s');
  });
  it('encerrado NÃO promete atualização automática', () => {
    const label = matchUpdatedLabel(mk('finished'), '10:00:00');
    assert.ok(label.includes('partida encerrada'));
    assert.ok(label.includes('sem atualização automática'));
    assert.ok(!label.includes('15 s'));
  });
  it('agendado NÃO promete atualização automática', () => {
    const label = matchUpdatedLabel(mk('notstarted'), '10:00:00');
    assert.ok(label.includes('partida agendada'));
    assert.ok(label.includes('sem atualização automática'));
    assert.ok(!label.includes('15 s'));
  });
});

describe('placar por período a partir dos lances reais (item 1)', () => {
  // Viking 3x2 Feyenoord, minutos ESPN (displayValue): 13', 19', 25',
  // 77', 87' — 1º tempo 2x1, final 3x2.
  const goals = [
    { id: 'g1', type: 'goal' as const, time: 13, isHome: true, player: { name: 'Kristoffer Askildsen' } },
    { id: 'g2', type: 'goal' as const, time: 19, isHome: true, player: { name: 'Peter Christiansen' } },
    { id: 'g3', type: 'goal' as const, time: 25, isHome: false, player: { name: 'Givairo Read' } },
    { id: 'g4', type: 'goal' as const, time: 77, isHome: true, player: { name: 'Gianni Stensness' } },
    { id: 'g5', type: 'goal' as const, time: 87, isHome: false, player: { name: 'Luciano Valente' } },
  ];

  it('periodOfIncident: 45\' é 1º tempo; 46\' é 2º; 90\'+3 continua 2º tempo', () => {
    assert.equal(periodOfIncident(45), '1º tempo');
    assert.equal(periodOfIncident(46), '2º tempo');
    assert.equal(periodOfIncident(90), '2º tempo');
    assert.equal(periodOfIncident(91), 'Prorrogação');
  });

  it('goalsMatchScore: 5 gols casam com 3x2; com o gol fantasma (6º), não', () => {
    assert.equal(goalsMatchScore(goals, 3, 2), true);
    const ghost = { id: 'g6', type: 'goal' as const, time: 90, isHome: false, player: { name: 'Gaoussou Diarra' } };
    assert.equal(goalsMatchScore([...goals, ghost], 3, 2), false);
    assert.equal(goalsMatchScore(goals, undefined, 2), false);
  });

  it('periodEndScore: 1º tempo 2x1, 2º tempo 3x2', () => {
    assert.deepEqual(periodEndScore(goals, '1º tempo'), [2, 1]);
    assert.deepEqual(periodEndScore(goals, '2º tempo'), [3, 2]);
  });

  it('runningScoresAfterGoals: o selo de cada gol (1x0, 2x0, 2x1, 3x1, 3x2)', () => {
    const running = runningScoresAfterGoals(goals);
    assert.deepEqual(running.map((r) => `${r.home}x${r.away}`), ['1x0', '2x0', '2x1', '3x1', '3x2']);
  });
});

describe('splitBenchByEntered — quem entrou sai do banco (item 1)', () => {
  const bench: LineupPlayer[] = [
    { id: '402344', name: 'Gaoussou Diarra', number: 27, position: 'A' },
    { id: '415052', name: 'Shaqueel Van Persie', number: 49, position: 'A' },
    { id: '332362', name: 'Gonçalo Borges', number: 11, position: 'M' },
  ];
  const incidents = [
    { id: 's1', type: 'substitution' as const, time: 79, isHome: false, playerIn: { name: 'Gaoussou Diarra' }, playerOut: { name: 'Jerayno Schaken' } },
    { id: 's2', type: 'substitution' as const, time: 79, isHome: false, playerIn: { name: 'Shaqueel Van Persie' }, playerOut: { name: 'Nacho Ferri' } },
  ];

  it('Diarra e van Persie (79\') vão para "entraram"; Borges fica no banco', () => {
    const { entered, unused } = splitBenchByEntered(bench, incidents, false);
    assert.deepEqual(entered.map((e) => e.player.name), ['Gaoussou Diarra', 'Shaqueel Van Persie']);
    assert.equal(entered[0].minute, 79);
    assert.deepEqual(unused.map((p) => p.name), ['Gonçalo Borges']);
  });

  it('sem substituições registradas, o banco volta intacto', () => {
    const { entered, unused } = splitBenchByEntered(bench, [], false);
    assert.equal(entered.length, 0);
    assert.equal(unused.length, 3);
  });

  it('substituição do outro time não tira ninguém deste banco', () => {
    const homeSub = [{ id: 's9', type: 'substitution' as const, time: 71, isHome: true, playerIn: { name: 'Gaoussou Diarra' }, playerOut: { name: 'Alguém' } }];
    const { entered } = splitBenchByEntered(bench, homeSub, false);
    assert.equal(entered.length, 0);
  });
});
