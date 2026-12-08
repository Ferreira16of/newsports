// New Sports — redesign da página do jogo (2026-12-08, grade de 4 faixas).
// Provas do que a especificação pediu: filtro de lances por tipo,
// timeline com nós sólidos e selo "MAIS RECENTE", donut 168px com
// seletor de métrica, escalações em largura total com contagem,
// Compartilhar no topo e na barra mobile, 5 segmentos.
// Fixtures de teste (dados inventados só para o teste, nunca conteúdo
// de produção). Não toca em rede nem no Supabase.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { countIncidentsByType, filterIncidentsByType } from '../src/lib/match.js';
import MatchEventFilter from '../src/components/MatchEventFilter.js';
import MatchTimeline from '../src/components/MatchTimeline.js';
import LineupComparison from '../src/components/LineupComparison.js';
import StatsDonut from '../src/components/StatsDonut.js';
import type { Incident, MatchLineups, MatchStats } from '../src/types.js';

const ROOT = join(import.meta.dirname, '..');
const src = (p: string) => readFileSync(join(ROOT, p), 'utf8');

// --- fixtures de teste ---

function incident(
  id: number,
  type: Incident['type'],
  time: number,
  extra: Partial<Incident> = {},
): Incident {
  return { id, type, time, isHome: true, text: 'Test incident', ...extra };
}

const INCIDENTS: Incident[] = [
  incident(1, 'goal', 12, { player: { name: 'Atacante A' }, homeScore: 1, awayScore: 0 }),
  incident(2, 'yellowCard', 23, { player: { name: 'Volante B' } }),
  incident(3, 'substitution', 60, { playerIn: { name: 'Reserva C' }, playerOut: { name: 'Titular D' } }),
  incident(4, 'goal', 78, { player: { name: 'Atacante A' }, homeScore: 2, awayScore: 0 }),
  incident(5, 'redCard', 85, { player: { name: 'Zagueiro E' } }),
  incident(6, 'var', 88),
];

const LINEUPS: MatchLineups = {
  home: {
    formation: '4-3-3',
    coach: 'Técnico Casa',
    starting: Array.from({ length: 11 }, (_, i) => ({
      id: `h${i}`, name: `Jogador Casa ${i + 1}`, number: i + 1, position: (i === 0 ? 'G' : 'D') as 'G' | 'D',
    })),
    bench: [{ id: 'hb1', name: 'Reserva Casa', number: 12, position: 'SUB' }],
  },
  away: {
    formation: '4-4-2',
    coach: 'Técnico Fora',
    starting: Array.from({ length: 11 }, (_, i) => ({
      id: `a${i}`, name: `Jogador Fora ${i + 1}`, number: i + 1, position: (i === 0 ? 'G' : 'M') as 'G' | 'M',
    })),
    bench: [],
  },
};

const STATS: MatchStats = {
  possession: [58, 42],
  shotsTotal: [14, 10],
  shotsOnTarget: [6, 4],
  corners: [7, 3],
  fouls: [11, 13],
  yellowCards: [2, 3],
  redCards: [0, 0],
  passes: [512, 388],
  passAccuracy: [87, 81],
};

describe('filterIncidentsByType — filtro local de lances', () => {
  it('all devolve tudo', () => {
    assert.equal(filterIncidentsByType(INCIDENTS, 'all').length, 6);
  });
  it('goals devolve só os gols', () => {
    assert.deepEqual(filterIncidentsByType(INCIDENTS, 'goals').map((i) => i.id), [1, 4]);
  });
  it('cards devolve amarelo e vermelho', () => {
    assert.deepEqual(filterIncidentsByType(INCIDENTS, 'cards').map((i) => i.id), [2, 5]);
  });
  it('substitutions devolve só as trocas', () => {
    assert.deepEqual(filterIncidentsByType(INCIDENTS, 'substitutions').map((i) => i.id), [3]);
  });
  it('others devolve o resto (VAR, sem inventar placar parcial)', () => {
    assert.deepEqual(filterIncidentsByType(INCIDENTS, 'others').map((i) => i.id), [6]);
  });
  it('countIncidentsByType soma as contagens dos chips', () => {
    assert.deepEqual(countIncidentsByType(INCIDENTS), {
      all: 6, goals: 2, cards: 2, substitutions: 1, others: 1,
    });
  });
});

describe('MatchEventFilter — faixa de filtros por tipo', () => {
  it('renderiza os 5 chips com contagem e o ativo marcado', () => {
    const html = renderToStaticMarkup(
      createElement(MatchEventFilter, {
        filter: 'goals',
        onChange: () => {},
        counts: { all: 6, goals: 2, cards: 2, substitutions: 1, others: 1 },
      }),
    );
    for (const label of ['Todos', 'Gols', 'Cartões', 'Substituições', 'Outros']) {
      assert.ok(html.includes(label), `chip "${label}" não renderizou`);
    }
    assert.ok(html.includes('match-event-filter-chip active'), 'chip ativo não tem a classe active');
    assert.ok(html.includes('aria-pressed="true"'), 'chip ativo não tem aria-pressed');
    assert.ok(html.includes('match-event-filter-dot'), 'bolinha colorida por tipo sumiu');
  });
});

describe('MatchTimeline — trilho com peso', () => {
  const base = { incidents: INCIDENTS, homeName: 'Time A', awayName: 'Time B', homeScore: 2, awayScore: 0 };

  it('nós sólidos com cor por tipo; só o gol mantém o marcador visual', () => {
    const html = renderToStaticMarkup(createElement(MatchTimeline, base));
    assert.ok(html.includes('match-timeline-node node-goal'), 'nó de gol sumiu');
    assert.ok(html.includes('match-timeline-node node-yellow'), 'nó de cartão amarelo sumiu');
    assert.ok(html.includes('match-timeline-node node-red'), 'nó de cartão vermelho sumiu');
    assert.ok(html.includes('match-timeline-node node-sub'), 'nó de substituição sumiu');
    assert.ok(html.includes('match-timeline-node node-other'), 'nó de outros sumiu');
    assert.ok(!html.includes('match-timeline-icon'), 'ícone emoji solto voltou ao trilho');
    assert.ok(html.includes('⚽'), 'bola do nó de gol sumiu');
  });
  it('filtro goals mostra só os gols', () => {
    const html = renderToStaticMarkup(createElement(MatchTimeline, { ...base, filter: 'goals' }));
    assert.ok(html.includes('2 x 0'), 'placar do gol sumiu');
    assert.ok(!html.includes('Cartão Amarelo'), 'filtro goals deixou passar cartão');
    assert.ok(!html.includes('Substituição'), 'filtro goals deixou passar substituição');
  });
  it('filtro sem lance mostra o estado vazio do filtro', () => {
    const html = renderToStaticMarkup(
      createElement(MatchTimeline, { ...base, incidents: INCIDENTS.filter((i) => i.type !== 'goal'), filter: 'goals' }),
    );
    assert.ok(html.includes('Nenhum lance deste tipo'), 'estado vazio do filtro sumiu');
  });
  it('ao vivo, o lance mais recente ganha o selo MAIS RECENTE', () => {
    const html = renderToStaticMarkup(createElement(MatchTimeline, { ...base, live: true }));
    assert.ok(html.includes('Mais recente'), 'selo MAIS RECENTE sumiu no jogo ao vivo');
    assert.ok(html.includes('match-timeline-item latest'), 'anel do lance mais recente sumiu');
    const finished = renderToStaticMarkup(createElement(MatchTimeline, { ...base, live: false }));
    assert.ok(!finished.includes('Mais recente'), 'selo MAIS RECENTE apareceu no jogo encerrado');
  });
  it('grupos por período continuam colapsáveis com placar', () => {
    const html = renderToStaticMarkup(createElement(MatchTimeline, base));
    assert.ok(html.includes('1º tempo'), 'grupo 1º tempo sumiu');
    assert.ok(html.includes('2º tempo'), 'grupo 2º tempo sumiu');
    assert.ok(html.includes('aria-expanded'), 'grupo perdeu o aria-expanded');
  });
});

describe('StatsDonut — seletor de métrica e barras versus', () => {
  it('barras versus: vencedor em destaque, perdedor em muted', () => {
    const html = renderToStaticMarkup(
      createElement(StatsDonut, { stats: STATS, homeLabel: 'Time A', awayLabel: 'Time B' }),
    );
    // Posse 58 x 42: mandante vence; Faltas 11 x 13: visitante vence.
    assert.ok(html.includes('stat-value winner'), 'valor vencedor sem destaque');
    assert.ok(html.includes('stat-value loser'), 'valor perdedor sem muted');
    assert.ok(html.includes('Posse de bola'), 'ordem das métricas: Posse não é a primeira');
    const posseAt = html.indexOf('Posse de bola');
    const shotsAt = html.indexOf('Finalizações', posseAt + 1);
    assert.ok(posseAt > -1 && shotsAt > posseAt, 'Posse deve vir antes de Finalizações');
  });
});

describe('LineupComparison — confronto em largura total', () => {
  it('renderiza os dois times com escudo, formação e técnico', () => {
    const html = renderToStaticMarkup(
      createElement(LineupComparison, {
        homeName: 'Time A', awayName: 'Time B', lineups: LINEUPS, side: 'home', onSideChange: () => {},
      }),
    );
    assert.ok(html.includes('Time A'), 'card do mandante sumiu');
    assert.ok(html.includes('Time B'), 'card do visitante sumiu');
    assert.ok(html.includes('4-3-3'), 'formação do mandante sumiu');
    assert.ok(html.includes('Técnico: Técnico Casa'), 'técnico do mandante sumiu');
    assert.ok(html.includes('Jogador Casa 1'), 'titular do mandante sumiu');
    assert.ok(html.includes('Banco de reservas'), 'banco em chips sumiu');
    assert.ok(html.includes('lineup-toggle'), 'toggle Mandante/Visitante sumiu (mobile)');
    assert.ok(html.includes('lineup-cards show-home'), 'classe show-home sumiu');
  });
});

describe('MatchDetailView — ações e estrutura da grade nova', () => {
  const code = src('src/views/MatchDetailView.tsx');

  it('topo tem Compartilhar + Atualizar + Acompanhar (desktop)', () => {
    assert.ok(code.includes('Compartilhar'), 'botão Compartilhar sumiu do topo');
    assert.ok(code.includes('navigator.clipboard.writeText(window.location.href)'), 'compartilhar não copia o link');
    assert.ok(code.includes('Link copiado'), 'confirmação "Link copiado" sumiu');
    assert.ok(code.includes('match-top-follow'), 'botão Acompanhar do topo (desktop) sumiu');
    assert.ok(code.includes('Acompanhando ✓'), 'estado "Acompanhando ✓" sumiu');
  });
  it('StickyActionBar tem Acompanhar · Compartilhar · Atualizar', () => {
    assert.ok(code.includes('<StickyActionBar>'), 'StickyActionBar sumiu');
    const bar = code.slice(code.indexOf('<StickyActionBar>'));
    assert.ok(bar.indexOf('Acompanhar partida') < bar.indexOf('Compartilhar'), 'Acompanhar não é o primeiro da barra');
    assert.ok(bar.indexOf('Compartilhar') < bar.indexOf('Atualizar'), 'Compartilhar não está entre Acompanhar e Atualizar');
  });
  it('segmentos são 5 (Lances · Estatísticas · Escalações · Sobre · Rodada)', () => {
    for (const key of [`key: 'incidents'`, `key: 'stats'`, `key: 'lineups'`, `key: 'about'`, `key: 'round'`]) {
      assert.ok(code.includes(key), `segmento ${key} sumiu`);
    }
    assert.ok(code.includes('match-about'), 'âncora Sobre sumiu');
    assert.ok(code.includes('match-round'), 'âncora Rodada sumiu');
  });
  it('grade nova: faixa 1, escalações em largura total, faixa 3', () => {
    assert.ok(code.includes('match-grid'), 'grade .match-grid sumiu');
    assert.ok(code.includes('match-band-events-stats'), 'faixa Lances+Estatísticas sumiu');
    assert.ok(code.includes('match-lineups-band'), 'faixa de escalações sumiu');
    assert.ok(code.includes('match-band-context-round'), 'faixa Sobre+Rodada sumiu');
    assert.ok(code.includes('<MatchEventFilter'), 'faixa de filtros não está na view');
    assert.ok(code.includes('filter={eventFilter}'), 'filtro não chega à MatchTimeline');
  });
  it('título das escalações traz a contagem real de titulares', () => {
    assert.ok(code.includes('titulares'), 'contagem de titulares sumiu do título');
    assert.ok(code.includes('displayLineups.home.starting.length + displayLineups.away.starting.length'), 'contagem não é dado real');
  });
  it('placar-herói sem props de refresh; polling de 15s mantido', () => {
    // Redesign v2 (§5.2): o herói recebe os incidentes para a linha
    // de gols em texto cinza — sem onRefresh (nunca teve, não volta).
    // displayIncidents = união ESPN + Sofascore (§11.6).
    assert.ok(code.includes('<ScoreHeader match={match} incidents={displayIncidents} />'), 'ScoreHeader perdeu a linha de gols (incidents)');
    assert.ok(!code.includes('onRefresh'), 'ScoreHeader voltou a receber onRefresh');
    assert.ok(code.includes('setInterval(fetchData, 15000)'), 'polling de 15s sumiu');
    assert.ok(code.includes('live={isLive(match)}'), 'estado ao vivo não chega à timeline');
  });
});
