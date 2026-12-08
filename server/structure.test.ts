// New Sports — testes de estrutura do redesign total (2026-12-08).
// Verificam por leitura estática do código que o esqueleto mudou:
// shell novo, componentes novos, classes antigas fora do CSS, nada de
// useDarkPage/ReadingProgress/partitionHomeArticles. Não tocam em rede
// nem no Supabase.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const src = (p: string) => readFileSync(join(ROOT, p), 'utf8');

const NEW_COMPONENTS = [
  'AppShell',
  'BottomTabBar',
  'AppRail',
  'AppSidebar',
  'SearchPalette',
  'LiveHub',
  'ScoreRow',
  'CompetitionChips',
  'FeedTimeline',
  'DayStrip',
  'DayListRow',
  'MatchTimeline',
  'StatsDonut',
  'StickyActionBar',
  'ScoreHeader',
  'ChecklistCard',
  'SettingsNav',
  'TeamFollowRow',
  'EditorRail',
  'EditorInfoRail',
  'ManageTable',
  'WidgetHeading',
];

describe('componentes novos (§11.1) existem', () => {
  for (const name of NEW_COMPONENTS) {
    it(`${name}.tsx existe`, () => {
      assert.ok(existsSync(join(ROOT, 'src/components', `${name}.tsx`)), `falta src/components/${name}.tsx`);
    });
  }
});

describe('componentes removidos (§11.3)', () => {
  it('useDarkPage.ts não existe', () => {
    assert.ok(!existsSync(join(ROOT, 'src/components/useDarkPage.ts')));
  });
  it('ReadingProgress.tsx não existe', () => {
    assert.ok(!existsSync(join(ROOT, 'src/components/ReadingProgress.tsx')));
  });
  it('nenhuma view importa useDarkPage ou ReadingProgress', () => {
    for (const view of ['HomeView', 'LiveMatchesView', 'MatchDetailView', 'NewsListView', 'ArticleDetailView', 'CalendarView', 'QuickNotesView', 'MyTeamsView', 'AdminView']) {
      const code = src(`src/views/${view}.tsx`);
      assert.ok(!code.includes('useDarkPage'), `${view} ainda importa useDarkPage`);
      assert.ok(!code.includes('ReadingProgress'), `${view} ainda importa ReadingProgress`);
    }
  });
  it('lib/home.ts não tem partitionHomeArticles; tem buildHomeFeed', () => {
    const code = src('src/lib/home.ts');
    assert.ok(!code.includes('export function partitionHomeArticles'));
    assert.ok(code.includes('export function buildHomeFeed'));
  });
  it('ui.tsx não exporta LiveMatchRow, MatchCard, ArticleCard, ArticleRow nem SectionHeading', () => {
    const code = src('src/components/ui.tsx');
    for (const name of ['LiveMatchRow', 'MatchCard', 'ArticleCard', 'ArticleRow', 'SectionHeading']) {
      assert.ok(!code.includes(`export function ${name}`), `ui.tsx ainda exporta ${name}`);
    }
    for (const name of ['TeamLogo', 'TypoCover', 'Empty', 'SkeletonCard', 'SkeletonRow', 'competitionColor']) {
      assert.ok(code.includes(name), `ui.tsx perdeu ${name}`);
    }
  });
});

describe('cada rota renderiza sua nova estrutura', () => {
  const expectations: Record<string, string[]> = {
    'src/App.tsx': ['AppShell', 'SearchPalette'],
    'src/components/AppShell.tsx': ['BottomTabBar', 'AppRail', 'AppSidebar', 'AppFooter'],
    'src/views/HomeView.tsx': ['LiveHub', 'CompetitionChips', 'FeedTimeline', 'DayStrip'],
    'src/views/LiveMatchesView.tsx': ['ScoreRow', 'live-toolbar'],
    'src/views/MatchDetailView.tsx': ['ScoreHeader', 'StickyActionBar', 'MatchTimeline', 'MatchStatsGroups', 'match-round', 'selectRoundMatches'],
    'src/views/NewsListView.tsx': ['FeedTimeline', 'CompetitionChips'],
    'src/views/ArticleDetailView.tsx': ['StickyActionBar', 'mini-header', 'article-rail-left', 'related-strip-section', 'selectRelated'],
    'src/views/CalendarView.tsx': ['DayStrip', 'DayListRow', 'calendar-more-days'],
    'src/views/QuickNotesView.tsx': ['FeedTimeline', 'new-notes-pill'],
    'src/views/MyTeamsView.tsx': ['SettingsNav', 'ChecklistCard', 'TeamFollowRow'],
    'src/views/AdminView.tsx': ['EditorRail', 'EditorInfoRail', 'ManageTable', 'editor-topbar'],
  };
  for (const [file, markers] of Object.entries(expectations)) {
    for (const marker of markers) {
      it(`${file} contém ${marker}`, () => {
        assert.ok(src(file).includes(marker), `${file} não contém ${marker}`);
      });
    }
  }
});

describe('CSS estrutural (§11.2)', () => {
  const css = () => src('src/index.css');
  // Regras, sem comentários: o cabeçalho do arquivo cita as classes
  // antigas como documentação do que foi removido.
  const rules = () => css().replace(/\/\*[\s\S]*?\*\//g, '');
  it('nenhuma classe do sistema antigo', () => {
    const dead = [
      '.topline',
      '.site-header',
      '.masthead-',
      '.main-nav',
      '.live-strip',
      '.hero-article',
      '.hero-empty',
      '.comp-strip',
      '.top-list',
      '.article-grid',
      '.notes-section',
      '.schedule-callout',
      '.scoreboard',
      '.tournament-group',
      // '.match-grid' saiu da lista de mortos: o redesign da página do
      // jogo (2026-12-08) reutilizou o nome para a grade nova de 4 faixas.
      '.calendar-toolbar',
      '.page-intro',
      '.team-grid',
      '.team-chip',
      '.admin-panel',
      '.live-row',
      '.article-row',
      '.match-row',
      '.section-heading',
    ];
    for (const cls of dead) {
      assert.ok(!rules().includes(cls), `index.css ainda contém ${cls}`);
    }
  });
  it('classes do novo sistema existem', () => {
    const alive = [
      '.app-rail',
      '.app-sidebar',
      '.bottom-tab-bar',
      '.app-topbar',
      '.live-hub',
      '.score-row',
      '.feed-timeline',
      '.day-strip',
      '.day-row',
      '.match-timeline',
      '.match-grid',
      '.stats-donut',
      '.sticky-action-bar',
      '.settings-nav',
      '.editor-rail',
      '.manage-table',
      '.comp-chips',
      '.search-palette',
      '.app-footer',
    ];
    for (const cls of alive) {
      assert.ok(css().includes(cls), `index.css não contém ${cls}`);
    }
  });
  it('tokens de cor/tipo não mudaram (paleta azul da rodada 2)', () => {
    const c = css();
    for (const token of ['#0a1e33', '#0d1738', '#0c2e4e', '#635bff', '#7a73ff', '#9ecbff', '#f7f8f8', '#d0d6e0', '#8a8f98']) {
      assert.ok(c.toLowerCase().includes(token), `token ${token} sumiu do CSS`);
    }
  });
  it('zero verde no CSS', () => {
    const c = rules().toLowerCase();
    assert.ok(!c.includes('#6eff3f'), 'CSS contém verde neon #6EFF3F');
    assert.ok(!c.includes('#177a24'), 'CSS contém verde escuro #177a24');
  });
  it('barras de rolagem estilizadas (identidade escuro-azul)', () => {
    const c = rules().toLowerCase();
    assert.ok(c.includes('::-webkit-scrollbar-thumb'), 'CSS não estiliza ::-webkit-scrollbar-thumb');
    assert.ok(c.includes('::-webkit-scrollbar-track'), 'CSS não estiliza ::-webkit-scrollbar-track');
    assert.ok(c.includes('scrollbar-color'), 'CSS não define scrollbar-color (Firefox)');
    assert.ok(c.includes('scrollbar-width: thin'), 'CSS não define scrollbar-width: thin (Firefox)');
    assert.ok(c.includes('#635bff'), 'thumb da scrollbar não usa o acento #635BFF');
  });
});

describe('App.tsx não tem mais masthead/topline/live-strip', () => {
  it('sem classes antigas no App', () => {
    const code = src('src/App.tsx');
    for (const marker of ['topline', 'masthead-nav', 'live-strip', 'site-footer', 'menu-toggle']) {
      assert.ok(!code.includes(marker), `App.tsx ainda contém ${marker}`);
    }
  });
});

describe('rodada 2 — rótulos e estados de carregamento honestos (itens 4–7)', () => {
  it('item 4: TodayNumbers rotula o ao vivo como "dos seus times", nunca "Ao vivo agora" genérico', () => {
    const code = src('src/components/TodayNumbers.tsx');
    assert.ok(code.includes("label: 'Ao vivo dos seus times'"), 'TodayNumbers perdeu o rótulo preciso');
    assert.ok(!code.includes("label: 'Ao vivo agora'"), 'TodayNumbers voltou ao rótulo genérico que lia-se como contagem global');
  });
  it('item 5: pílulas do calendário mostram "—" no carregamento, nunca 0 literal', () => {
    const code = src('src/views/CalendarView.tsx');
    assert.ok(code.includes('countsUnknown'), 'CalendarView perdeu o estado countsUnknown');
    assert.ok(code.includes('pillCount(counts.all)'), 'pílula Todos não usa pillCount');
    assert.ok(code.includes('pillCount(counts.live)'), 'pílula Ao vivo não usa pillCount');
    assert.ok(code.includes('pillCount(counts.finished)'), 'pílula Finalizados não usa pillCount');
    assert.ok(code.includes('pillCount(counts.scheduled)'), 'pílula Agendados não usa pillCount');
    assert.ok(code.includes('Carregando…'), 'CalendarView não mostra "Carregando…" enquanto carrega');
    assert.ok(!code.includes('Todos ({counts.all})'), 'pílula Todos ainda mostra o 0 literal no carregamento');
    assert.ok(!code.includes('height: 180'), 'CalendarView ainda usa os blocos vazios gigantes de 180px no carregamento');
  });
  it('item 6: calendário tem título de mês com formatMonthYear ("Dezembro de 2026")', () => {
    const code = src('src/views/CalendarView.tsx');
    assert.ok(code.includes('formatMonthYear'), 'CalendarView não usa formatMonthYear');
    assert.ok(code.includes('calendar-month-title'), 'CalendarView não renderiza o título do mês');
    assert.ok(src('src/index.css').includes('.calendar-month-title'), 'CSS não tem .calendar-month-title');
  });
  it('item 7: Plantão da home deduplica contra o feed (selectPlantaoNotes)', () => {
    const home = src('src/views/HomeView.tsx');
    assert.ok(home.includes('selectPlantaoNotes'), 'HomeView não deduplica o Plantão contra o feed');
    assert.ok(home.includes('plantaoNotes'), 'HomeView não usa a lista deduplicada no widget');
    assert.ok(home.includes('plantaoNotes.slice(0, 3)'), 'Plantão não renderiza a lista deduplicada');
    assert.ok(src('src/lib/home.ts').includes('export function selectPlantaoNotes'), 'lib/home.ts não exporta selectPlantaoNotes');
  });
  it('item 1: groupByTournament usa o id da liga como chave (nunca só o nome)', () => {
    const code = src('src/lib/match.ts');
    assert.ok(code.includes('export function tournamentKey'), 'lib/match.ts perdeu tournamentKey');
    assert.ok(code.includes('key: string'), 'MatchGroup não carrega a chave estável do grupo');
  });
});

describe('fonte única de ao vivo (defeito 4 — home + meus-times)', () => {
  // O defeito 4 era a sidebar dizer "nenhum jogo ao vivo" enquanto o
  // hub listava 5: cada view tinha seu próprio fetch com semântica de
  // erro diferente. O App é o único que busca ao vivo (refreshLive com
  // applyLiveRefresh, que mantém a última lista boa no erro); as views
  // recebem a lista como prop. Se alguma view voltar a buscar ao vivo
  // por conta própria, este teste quebra de propósito.
  it('só App.tsx chama getLiveMatches (fora a definição em lib/api.ts)', () => {
    for (const file of [
      'src/views/HomeView.tsx',
      'src/views/MyTeamsView.tsx',
      'src/views/LiveMatchesView.tsx',
      'src/views/CalendarView.tsx',
      'src/views/MatchDetailView.tsx',
      'src/components/AppSidebar.tsx',
      'src/components/SearchPalette.tsx',
    ]) {
      const code = src(file);
      assert.ok(!code.includes('getLiveMatches'), `${file} ainda busca ao vivo por conta própria`);
    }
    assert.ok(src('src/App.tsx').includes('getLiveMatches'), 'App.tsx perdeu o fetch de ao vivo');
  });
  it('App.tsx passa a lista ao vivo para HomeView, MyTeamsView e LiveMatchesView', () => {
    const code = src('src/App.tsx');
    assert.ok(code.includes('<HomeView live={live}'), 'App não passa live para HomeView');
    assert.ok(code.includes('<MyTeamsView live={live}'), 'App não passa live para MyTeamsView');
    assert.ok(code.includes('live={live}'), 'App não passa live para LiveMatchesView');
  });
  it('HomeView e MyTeamsView recebem live como prop e não têm estado próprio de ao vivo', () => {
    for (const view of ['HomeView', 'MyTeamsView']) {
      const code = src(`src/views/${view}.tsx`);
      assert.ok(code.includes(`{ live }: { live: Match[] }`), `${view} não recebe live como prop`);
      assert.ok(!code.includes('setLive('), `${view} ainda tem estado próprio de ao vivo`);
    }
  });
  it('HomeView mantém o fetch de calendário (janela de 7 dias com hoje); MyTeamsView mantém o de hoje', () => {
    // Redesign v2 (§2.4): a home busca a janela de 7 dias centrada na
    // data do hub (weekWindow inclui hoje ±3 dias) em vez de hoje +
    // amanhã separados — o calendário de hoje continua sendo buscado.
    const home = src('src/views/HomeView.tsx');
    assert.ok(home.includes('weekWindow(hubDate)'), 'HomeView perdeu a janela de 7 dias');
    assert.ok(home.includes('getCalendar(d)'), 'HomeView perdeu o fetch de calendário');
    assert.ok(src('src/views/MyTeamsView.tsx').includes('getCalendar(todayStr())'), 'MyTeamsView perdeu o calendário de hoje');
  });
  it('MyTeamsView mescla o ao vivo do App com o calendário do dia (por identidade, não só por id)', () => {
    // Item 4 (2026-12-08): a mescla por `String(id)` era o bug — o
    // mesmo jogo tem id ESPN no calendário e id Sofascore no ao vivo,
    // então contava duas vezes no total e zero no "ao vivo agora".
    // A mescla agora é `mergeMatches(calToday, live)` (lib/counts):
    // identidade = times + instante de início, versão ao vivo vence.
    const code = src('src/views/MyTeamsView.tsx');
    assert.ok(code.includes('mergeMatches(calToday, live)'), 'MyTeamsView não mescla live do App com o calendário por identidade');
    assert.ok(!code.includes('byId.set(String(m.id), m)'), 'MyTeamsView voltou à dedup só por id');
  });
});
