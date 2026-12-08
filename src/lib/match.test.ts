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
  groupByTournament,
  layoutPitchPlayers,
  playerInitials,
  playerPhotoUrl,
  playerPhotoUrls,
  sofaPlayerImageUrl,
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
  const mkMatch = (id: string, status: Match['status'], tournament = 'Brasileirão'): Match => ({
    id,
    externalId: id,
    tournament: { id: '1', name: tournament, country: 'Brasil' },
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
});

describe('playerPhotoUrls — cadeia ESPN → Sofascore → iniciais (§11.6)', () => {
  it('jogador ESPN com sofaId: headshot ESPN primeiro, foto Sofascore depois', () => {
    const urls = playerPhotoUrls({ id: '149479', name: 'Arild Østbø', number: 1, position: 'G', sofaId: 149479 });
    assert.equal(urls.length, 2);
    assert.ok(urls[0].includes('a.espncdn.com'));
    assert.ok(urls[1].includes('sofascore.com/api/v1/player/149479/image'));
  });
  it('jogador ESPN sem sofaId: só o headshot; jogador Sofascore: só a foto Sofascore', () => {
    const espn = playerPhotoUrls({ id: '180047', name: 'Jogador', number: 1, position: 'G' });
    assert.equal(espn.length, 1);
    assert.ok(espn[0].includes('a.espncdn.com'));
    const sofa = playerPhotoUrls({ id: 149479, name: 'Arild Østbø', number: 1, position: 'G', idSource: 'sofascore', sofaId: 149479 });
    assert.equal(sofa.length, 1);
    assert.ok(sofa[0].includes('sofascore.com/api/v1/player/149479/image'));
  });
  it('id sintético não vira URL em nenhuma fonte', () => {
    assert.deepEqual(playerPhotoUrls({ id: 'espn-home-0', name: 'Jogador', number: 0, position: 'SUB' }), []);
    assert.equal(sofaPlayerImageUrl('abc'), null);
    assert.equal(sofaPlayerImageUrl(undefined), null);
  });
});
