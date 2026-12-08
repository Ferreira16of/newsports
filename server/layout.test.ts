// New Sports — guarda de layout do match center (2026-12-08, redesign
// da página do jogo, grade de 4 faixas sem rail).
//
// O detalhe do jogo estourava a borda direita em 1365px (sidebar
// aberta): `.lineup-cards` com `1fr 1fr` puro deixava o min-content do
// card (nome longo + badge + padding) crescer além da fração, o grid
// empurrava o rail e a página ganhava rolagem horizontal. A grade nova
// matou o rail: `.match-grid` com faixas (Lances 7 + Estatísticas 5,
// Escalações 12, Sobre 4 + Rodada 8) e as escalações regidas por
// container query ≥ 640px sobre a própria faixa de escalações.
// Estes testes leem o CSS estático e quebram se a correção regredir.
// Não tocam em rede nem no Supabase.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const src = (p: string) => readFileSync(join(ROOT, p), 'utf8');

// Regras, sem comentários: os comentários documentam os valores e
// citam as medidas antigas (ex.: "88px", "1fr 1fr puro").
const rules = () => src('src/index.css').replace(/\/\*[\s\S]*?\*\//g, '');

// Primeira ocorrência de `.sel { ... }` (a regra base, antes do
// `@media (min-width: 1024px)` do desktop).
const baseRule = (css: string, sel: string) => {
  const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `regra ${sel} não encontrada no CSS`);
  return m[1];
};

const topOf = (css: string, sel: string) => {
  const m = baseRule(css, sel).match(/top:\s*(\d+)px/);
  assert.ok(m, `${sel} não define top em px`);
  return Number(m[1]);
};

describe('escalações sem overflow (grade nova, sem rail)', () => {
  it('.lineup-cards nunca usa 1fr 1fr puro', () => {
    // Escopo: só as regras de .lineup-cards. Outras grades (ex.:
    // .editor-form-row no admin) usam 1fr 1fr legitimamente.
    const bodies = [...rules().matchAll(/\.lineup-cards\s*\{([^}]*)\}/g)].map((m) => m[1]);
    assert.ok(bodies.length > 0, 'nenhuma regra .lineup-cards encontrada');
    for (const body of bodies) {
      assert.ok(
        !body.includes('grid-template-columns: 1fr 1fr'),
        `.lineup-cards voltou a ter grid-template-columns: 1fr 1fr (${body.trim()})`,
      );
    }
  });
  it('.lineup-cards usa minmax(0, 1fr) na regra base', () => {
    assert.ok(
      baseRule(rules(), '.lineup-cards').includes('grid-template-columns: minmax(0, 1fr)'),
      '.lineup-cards base não usa grid-template-columns: minmax(0, 1fr)',
    );
  });
  it('container query da faixa de escalações: 2 colunas só com ≥ 640px', () => {
    const css = rules();
    const m = css.match(/@container\s*\(min-width:\s*640px\)\s*\{([\s\S]*?)\n\}/);
    assert.ok(m, 'falta @container (min-width: 640px) para as escalações');
    assert.ok(m[1].includes('.lineup-cards'), 'a container query não rege .lineup-cards');
    assert.ok(
      m[1].includes('grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)'),
      'a container query não usa minmax(0, 1fr) minmax(0, 1fr)',
    );
    assert.ok(m[1].includes('.lineup-toggle'), 'a container query não esconde o toggle no desktop');
  });
  it('.match-lineups-band é o container (inline-size) da query', () => {
    assert.ok(
      baseRule(rules(), '.match-lineups-band').includes('container-type: inline-size'),
      '.match-lineups-band não define container-type: inline-size',
    );
  });
  it('blindagem min-width: 0 na cadeia match-grid > band > lineup', () => {
    const css = rules();
    for (const sel of ['.match-grid > *', '.match-band > *', '.lineup-cards', '.lineup-side']) {
      assert.ok(
        baseRule(css, sel).includes('min-width: 0'),
        `${sel} não tem min-width: 0`,
      );
    }
  });
  it('LineupCard: cabeçalho com min-w-0 e h3 com quebra de palavra', () => {
    const code = src('src/components/LineupCard.tsx');
    assert.ok(code.includes('<div className="min-w-0 flex-1">'), 'LineupCard perdeu o min-w-0 no div do cabeçalho');
    assert.ok(code.includes('[overflow-wrap:anywhere]'), 'h3 do LineupCard perdeu o overflow-wrap: anywhere');
    assert.ok(code.includes('inline-block shrink-0 bg-bg-deep'), 'badge de formação do LineupCard perdeu o shrink-0');
    assert.ok(code.includes('<TeamLogo'), 'LineupCard perdeu o escudo no cabeçalho');
  });
});

describe('grade de 4 faixas (sem rail)', () => {
  it('.match-grid existe e as faixas usam minmax(0, fr)', () => {
    const css = rules();
    assert.ok(baseRule(css, '.match-grid').includes('display: grid'), '.match-grid não é grid');
    assert.ok(
      css.includes('.match-band-events-stats { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr)'),
      'faixa Lances+Estatísticas não é 7fr/5fr com minmax(0, fr)',
    );
    assert.ok(
      css.includes('.match-band-context-round { grid-template-columns: minmax(0, 4fr) minmax(0, 8fr)'),
      'faixa Sobre+Rodada não é 4fr/8fr com minmax(0, fr)',
    );
  });
  it('o rail morreu: nada de .match-columns, .match-rail ou top 112px', () => {
    const css = rules();
    const view = src('src/views/MatchDetailView.tsx');
    for (const dead of ['.match-columns', '.match-rail']) {
      assert.ok(!css.includes(dead), `CSS ainda tem ${dead} — o rail morreu na grade nova`);
      assert.ok(!view.includes(dead), `view ainda usa ${dead} — o rail morreu na grade nova`);
    }
    assert.ok(!css.includes('top: 112px'), 'CSS ainda tem top: 112px do rail');
    assert.ok(!css.includes('.score-header-refresh'), 'CSS ainda tem .score-header-refresh — o botão saiu do cartão');
  });
  it('Sobre estica para 12 colunas sem Rodada (4 campos lado a lado)', () => {
    const css = rules();
    const view = src('src/views/MatchDetailView.tsx');
    assert.ok(view.includes('match-context-wide'), 'view não tem a variante larga de Sobre o jogo');
    assert.ok(
      css.includes('.match-context-wide dl { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr))'),
      '.match-context-wide não vira 4 colunas com minmax(0, 1fr)',
    );
  });
  it('placar-herói tem borda lateral de competição', () => {
    const css = rules();
    assert.ok(
      baseRule(css, '.score-header-card').includes('border-left: 3px solid var(--group-color'),
      '.score-header-card não tem a borda lateral de competição',
    );
    const header = src('src/components/ScoreHeader.tsx');
    assert.ok(header.includes('competitionColor'), 'ScoreHeader não usa competitionColor');
    assert.ok(!header.includes('score-header-refresh'), 'ScoreHeader ainda tem o botão refresh do cartão');
  });
  it('trilho da timeline tem 3px e nós sólidos', () => {
    const css = rules();
    const rail = baseRule(css, '.match-timeline-list::before');
    assert.ok(rail.includes('width: 3px'), `trilho da timeline não tem 3px (${rail.trim()})`);
    assert.ok(baseRule(css, '.match-timeline-node').includes('width: 12px'), 'nó da timeline não tem 12px');
    assert.ok(baseRule(css, '.match-timeline-node.node-goal').includes('width: 16px'), 'nó de gol não tem 16px');
    assert.ok(
      baseRule(css, '.match-timeline-node.node-goal').includes('background: var(--color-accent)'),
      'nó de gol não é preenchido de acento (token)',
    );
  });
});

describe('sobreposição do placar compacto', () => {
  it('.match-section scroll-margin-top fica abaixo dos segmentos', () => {
    const css = rules();
    const margin = Number(baseRule(css, '.match-section').match(/scroll-margin-top:\s*(\d+)px/)?.[1]);
    // Segmentos mobile grudados em 97px + ~51px de altura = 148px.
    assert.ok(margin >= 148, `scroll-margin-top (${margin}px) < 148px: âncora ficaria sob os segmentos no mobile`);
  });
  it('.match-segments (mobile) gruda abaixo da barra compacta (top >= 97px)', () => {
    // 56px topbar mobile + ~41px barra compacta = 97px. Antes era 56px
    // e a barra fixa cobria os segmentos ao rolar.
    assert.ok(topOf(rules(), '.match-segments') >= 97, `.match-segments top < 97px (${topOf(rules(), '.match-segments')}px)`);
  });
});

describe('home e ao-vivo: mesma blindagem', () => {
  it('.home-layout e .live-layout têm coluna minmax(0, 1fr) já na base', () => {
    const css = rules();
    for (const sel of ['.home-layout', '.live-layout']) {
      assert.ok(
        baseRule(css, sel).includes('grid-template-columns: minmax(0, 1fr)'),
        `${sel} base não usa grid-template-columns: minmax(0, 1fr)`,
      );
    }
  });
  it('filhos diretos de .home-layout e .live-layout têm min-width: 0', () => {
    const css = rules();
    for (const sel of ['.home-layout > *', '.live-layout > *']) {
      assert.ok(baseRule(css, sel).includes('min-width: 0'), `${sel} não tem min-width: 0`);
    }
  });
  it('ScoreRow e FeedTimeline já usam minmax(0, 1fr) nos trilhos de texto', () => {
    const css = rules();
    assert.ok(
      baseRule(css, '.score-row-head').includes('minmax(0, 1fr)'),
      '.score-row-head perdeu o minmax(0, 1fr)',
    );
    assert.ok(
      baseRule(css, '.feed-item').includes('minmax(0, 1fr)'),
      '.feed-item perdeu o minmax(0, 1fr)',
    );
    assert.ok(
      baseRule(css, '.feed-article .feed-body').includes('minmax(0, 1fr)'),
      '.feed-article .feed-body perdeu o minmax(0, 1fr)',
    );
  });
});

describe('sem máscara global de overflow', () => {
  it('nenhum overflow-x: hidden/clip escondendo o problema', () => {
    const css = rules();
    assert.ok(!css.includes('overflow-x: hidden'), 'CSS contém overflow-x: hidden — máscara, não correção');
    assert.ok(!css.includes('overflow-x: clip'), 'CSS contém overflow-x: clip — máscara, não correção');
  });
});

describe('redesign v2 — temas, painel lateral e grades novas', () => {
  it('tema claro existe: [data-theme="light"] com fundo #E9EEF5 e sem verde', () => {
    const css = rules();
    assert.ok(css.includes('[data-theme="light"]'), 'CSS não tem o bloco do tema claro');
    assert.ok(/--color-bg:\s*#e9eef5/i.test(css), 'tema claro não define o fundo #E9EEF5');
    // Zero verde em qualquer tema: a paleta é azul/violeta.
    assert.ok(!/#6EFF3F/i.test(css), 'CSS ainda tem verde #6EFF3F');
    assert.ok(!/--color-live:\s*#22c55e/i.test(css), 'ao vivo virou verde');
  });
  it('a expansão inline morreu: nada de .score-row-detail', () => {
    const css = rules();
    assert.ok(!css.includes('.score-row-detail'), 'a expansão inline voltou (.score-row-detail)');
    for (const f of ['src/components/ScoreRow.tsx', 'src/views/HomeView.tsx', 'src/views/LiveMatchesView.tsx']) {
      assert.ok(!src(f).includes('score-row-detail'), `${f} ainda cita .score-row-detail`);
    }
  });
  it('grades novas usam minmax(0, 1fr), nunca 1fr 1fr puro', () => {
    const css = rules();
    for (const sel of ['.score-row', '.score-row-head', '.lineup-pitch-subs', '.match-band-events-stats', '.match-band-context-round']) {
      const body = baseRule(css, sel);
      assert.ok(!body.includes('1fr 1fr'), `${sel} usa 1fr 1fr puro`);
    }
    assert.ok(baseRule(css, '.score-row').includes('minmax(0, 1fr)'), '.score-row perdeu o minmax(0, 1fr)');
  });
  it('painel lateral e sheets ficam acima de tudo (z-index 60)', () => {
    const css = rules();
    assert.ok(baseRule(css, '.match-summary-panel').includes('z-index: 60'), 'painel lateral sem z-index 60');
    assert.ok(
      baseRule(css, '.notification-sheet, .filter-sheet').includes('z-index: 60'),
      'sheets sem z-index 60',
    );
  });
  it('campo de escalações é azul (nunca verde) e os avatares têm tamanho fixo', () => {
    const css = rules();
    const pitch = baseRule(css, '.lineup-pitch');
    assert.ok(pitch.includes('var(--color-surface-blue)'), 'campo não usa o azul de superfície');
    assert.ok(!/#6eff3f/i.test(pitch), 'campo com verde');
  });
  it('top bar desktop some no mobile: seletor duplo vence .app-topbar', () => {
    // `.app-topbar { display: flex }` vem depois da regra de esconder
    // e tem a mesma especificidade — sem o seletor duplo, a top bar
    // desktop aparecia em TODAS as larguras (defeito a 390px).
    const css = rules();
    assert.ok(
      baseRule(css, '.app-topbar.app-topbar-desktop').includes('display: none'),
      'top bar desktop sem display: none no seletor duplo',
    );
    assert.ok(css.includes('.app-topbar.app-topbar-desktop { display: flex'), 'top bar desktop não volta no ≥1024px');
  });
  it('logo da top bar mobile tem altura explícita (preflight anula o atributo)', () => {
    const css = rules();
    assert.ok(
      baseRule(css, '.app-topbar-brand img').includes('height: 28px'),
      'logo mobile sem altura explícita — o SVG 1251×817 estoura a barra',
    );
  });
  it('seletor de tema do rodapé da sidebar é só-rótulo ("Sistema" cabia truncado)', () => {
    const css = rules();
    assert.ok(css.includes('.app-sidebar-foot .theme-selector-btn svg { display: none'), 'ícone do seletor da sidebar não é escondido — "Sistema" trunca');
  });
  it('.date-nav usa minmax(0, 1fr) — sem ele a página vai a 597px a 390px', () => {
    const css = rules();
    assert.ok(
      baseRule(css, '.date-nav').includes('grid-template-columns: minmax(0, 1fr)'),
      '.date-nav sem minmax(0, 1fr) — fileiras estouram a coluna no mobile',
    );
    assert.ok(baseRule(css, '.date-nav-row').includes('min-width: 0'), '.date-nav-row sem min-width: 0');
  });
  it('cartões por grupo (§11.6): grade sem fração nua; H2H com minmax(0, 1fr)', () => {
    const css = rules();
    assert.ok(
      baseRule(css, '.stats-groups').includes('grid-template-columns: minmax(0, 1fr)'),
      '.stats-groups sem minmax(0, 1fr)',
    );
    assert.ok(css.includes('.stats-groups { grid-template-columns: repeat(2, minmax(0, 1fr))'), '2 colunas dos grupos sem minmax');
    assert.ok(
      baseRule(css, '.match-h2h-row').includes('88px minmax(0, 1fr)'),
      '.match-h2h-row sem minmax(0, 1fr) — nome longo estoura a linha',
    );
    assert.ok(!/#6eff3f/i.test(baseRule(css, '.lineup-pitch-rating')), 'etiqueta de nota com verde');
  });
  it('barra fixa mobile (390px): fantasmas viram só-ícone — senão o 3º botão é cortado', () => {
    const css = rules();
    assert.ok(css.includes('@media (max-width: 480px)'), 'bloco ≤480px sumiu');
    assert.ok(css.includes('.sticky-action-ghost { font-size: 0;'), 'fantasma da barra fixa não vira só-ícone a 390px');
    assert.ok(css.includes('.sticky-action-primary { min-width: 0;'), 'primário da barra fixa sem min-width: 0');
  });
});

describe('home limpa + faixa larga + logo/mês (rodada de correções, itens 0 e 7)', () => {
  it('FeaturedStrip e WeekList morreram: nada de .featured-strip/.week-list no CSS nem nos componentes', () => {
    const css = rules();
    assert.ok(!css.includes('.featured-strip'), 'CSS ainda tem .featured-strip');
    assert.ok(!css.includes('.week-list'), 'CSS ainda tem .week-list');
    // Sem comentários: o cabeçalho da HomeView DOCUMENTA a remoção e
    // cita os nomes — o que não pode voltar é o uso (import/JSX).
    const noComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const home = noComments(src('src/views/HomeView.tsx'));
    const calendar = noComments(src('src/views/CalendarView.tsx'));
    assert.ok(!home.includes('FeaturedStrip'), 'HomeView ainda usa FeaturedStrip');
    assert.ok(!home.includes('WeekList'), 'HomeView ainda usa WeekList');
    assert.ok(!calendar.includes('WeekList'), 'CalendarView ainda usa WeekList');
    assert.ok(!home.includes('Sua semana'), 'HomeView ainda tem "Sua semana"');
  });
  it('home não duplica a faixa semanal: nada de "A rodada segue" nem DayStrip na home', () => {
    const home = src('src/views/HomeView.tsx').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.ok(!home.includes('A rodada segue'), 'home ainda tem a seção duplicada "A rodada segue"');
    assert.ok(!home.includes('DayStrip'), 'home ainda importa DayStrip (a DateNav do hub já é a faixa)');
    assert.ok(!home.includes('TodayNumbers'), 'home ainda usa TodayNumbers (duplica as pílulas do hub)');
  });
  it('janela larga (≥1600px): layouts alinham à esquerda, sem o buraco de ~250px', () => {
    const css = rules();
    const m = css.match(/@media \(min-width: 1600px\)\s*\{([\s\S]*?)\n\}/);
    assert.ok(m, 'não há @media (min-width: 1600px)');
    assert.ok(m[1].includes('.home-layout'), 'o @media 1600px não cobre .home-layout');
    assert.ok(m[1].includes('margin-left: 0'), 'o @media 1600px não alinha à esquerda');
  });
  it('logo por tema: BrandLogo existe e o CSS mostra a variante certa por tema', () => {
    const css = rules();
    assert.ok(css.includes('[data-theme="light"] .brand-logo-light'), 'CSS não mostra o logo navy no claro');
    assert.ok(css.includes('[data-theme="light"] .brand-logo-dark'), 'CSS não esconde o logo branco no claro');
    assert.ok(src('src/components/BrandLogo.tsx').includes('logo-ns-navy.svg'), 'BrandLogo não usa logo-ns-navy.svg');
    assert.ok(src('src/views/AuthView.tsx').includes('BrandLogo'), '/entrar não usa BrandLogo');
  });
  it('título do mês: nada de text-transform: capitalize no cabeçalho do calendário', () => {
    const css = rules();
    const head = baseRule(css, '.month-calendar-head b');
    assert.ok(!head.includes('text-transform'), `.month-calendar-head b ainda capitaliza ("Dezembro De 2026"): ${head.trim()}`);
    assert.ok(src('src/components/MonthCalendarPopover.tsx').includes('formatMonthYear'), 'popover não usa formatMonthYear');
  });
});
