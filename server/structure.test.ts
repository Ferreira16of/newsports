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
    'src/views/MatchDetailView.tsx': ['ScoreHeader', 'StickyActionBar', 'MatchTimeline', 'StatsDonut'],
    'src/views/NewsListView.tsx': ['FeedTimeline', 'CompetitionChips'],
    'src/views/ArticleDetailView.tsx': ['StickyActionBar', 'mini-header', 'article-rail-left'],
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
      '.match-grid',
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
});

describe('App.tsx não tem mais masthead/topline/live-strip', () => {
  it('sem classes antigas no App', () => {
    const code = src('src/App.tsx');
    for (const marker of ['topline', 'masthead-nav', 'live-strip', 'site-footer', 'menu-toggle']) {
      assert.ok(!code.includes(marker), `App.tsx ainda contém ${marker}`);
    }
  });
});
