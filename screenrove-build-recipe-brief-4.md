# Reference recipe: Redesign ESTRUTURAL da pagina do jogo (/jogo/:id) do New Sports, app esportivo brasileiro. Hoje a pagina e uma pilha vertical: placar -> Lances (esquerda) + Estatisticas (direita) -> escalacoes enterradas la embaixo numa tira estreita de ~300px, com a coluna esquerda vazia (~60% da largura) depois dos Lances; as divisorias e o trilho da timeline sao frageis e genericos. A nova pagina e um match center de app esportivo de verdade: placar-heroi forte e fixo ao rolar; Lances com trilho de tempo de peso (linha grossa, marcadores de gol com destaque, filtro por tipo de lance); Estatisticas como tabela de comparacao (CodeSandbox) + donut com total no centro (Twenty) + barras; Escalacoes com presenca real, lado a lado em tabela de comparacao, nunca tira estreita no fim; Sobre o jogo como coluna de campos (Twenty); Outros jogos da rodada; acoes Atualizar / Acompanhar / Compartilhar. Decidir como Lances/Estatisticas/Escalacoes coexistem sem coluna vazia nem escalacao enterrada (grade equilibrada de widgets com ritmos proprios, estilo Sentry/Twenty, com rail direito estilo Shortcut). Modo escuro UNICO, paleta azul: navy #0A1E33, acento #635BFF, claro #7A73FF, rotulos #9ECBFF, textos #F7F8F8/#D0D6E0/#8A8F98, superfícies #0D1738/#0C2E4E/#0F1011. ZERO verde. Tipografia: Inter (UI/display) e Fira Code mono para placar e minutos. Sem copiar marca, logo, texto ou cor proprietaria de terceiros: so layout, ordem e comportamento, com a identidade NS. Responsivo: 1366px com sidebar aberta (largura de conteudo ~997px) e 390px mobile, SEM overflow horizontal e SEM sobreposicao. Regras duras: grids com minmax(0, 1fr), min-width: 0 em toda a cadeia, nada de 1fr 1fr puro; rail sticky com top acima da barra fixa do placar; segmentos mobile com top: 97px.

**Images: 6 of 6 attached to this message**, in this order: twenty-product-company-record, twenty-product-dashboard, checkly-product-events, shortcut-product-epic-detail, codesandbox-plan-details, sentry-product-dashboard. Look at them before building.

## What I want to build
Redesign ESTRUTURAL da pagina do jogo (/jogo/:id) do New Sports, app esportivo brasileiro. Hoje a pagina e uma pilha vertical: placar -> Lances (esquerda) + Estatisticas (direita) -> escalacoes enterradas la embaixo numa tira estreita de ~300px, com a coluna esquerda vazia (~60% da largura) depois dos Lances; as divisorias e o trilho da timeline sao frageis e genericos. A nova pagina e um match center de app esportivo de verdade: placar-heroi forte e fixo ao rolar; Lances com trilho de tempo de peso (linha grossa, marcadores de gol com destaque, filtro por tipo de lance); Estatisticas como tabela de comparacao (CodeSandbox) + donut com total no centro (Twenty) + barras; Escalacoes com presenca real, lado a lado em tabela de comparacao, nunca tira estreita no fim; Sobre o jogo como coluna de campos (Twenty); Outros jogos da rodada; acoes Atualizar / Acompanhar / Compartilhar. Decidir como Lances/Estatisticas/Escalacoes coexistem sem coluna vazia nem escalacao enterrada (grade equilibrada de widgets com ritmos proprios, estilo Sentry/Twenty, com rail direito estilo Shortcut). Modo escuro UNICO, paleta azul: navy #0A1E33, acento #635BFF, claro #7A73FF, rotulos #9ECBFF, textos #F7F8F8/#D0D6E0/#8A8F98, superfícies #0D1738/#0C2E4E/#0F1011. ZERO verde. Tipografia: Inter (UI/display) e Fira Code mono para placar e minutos. Sem copiar marca, logo, texto ou cor proprietaria de terceiros: so layout, ordem e comportamento, com a identidade NS. Responsivo: 1366px com sidebar aberta (largura de conteudo ~997px) e 390px mobile, SEM overflow horizontal e SEM sobreposicao. Regras duras: grids com minmax(0, 1fr), min-width: 0 em toda a cadeia, nada de 1fr 1fr puro; rail sticky com top acima da barra fixa do placar; segmentos mobile com top: 97px.

## Project instructions
Inspect the existing project and use its stack and conventions.
Read the screenshots before implementing. Say briefly which reference supplies each part of the result, then implement and verify it. The references are observed products, not source code.

## How to read this recipe
Each reference contributes one thing, named on its **Take** line. Take structure, content order and behaviour from the references. Take every visual token (colour, type, radius, spacing) from the visual direction section only. Where a reference's own look disagrees with the visual direction, the visual direction wins.

Never copy the references' words. Their headlines, prices, plan names, badges, feature lists and button labels belong to those products, and workspace or account names in the captures ("Screenrove", "Screenrove Research", avatar initials) are test data, not design.

## Your content first
Before building, write a short content outline for what I want to build: the feature rows to compare; column names and a few sample rows; list items with realistic sample data; the plans to choose between; navigation items; tab names. Use it everywhere a reference shows its own text. Don't invent claims such as ratings, review counts, insurance or customer numbers; leave clearly marked placeholders for them.

## Assets
No icons, illustrations, logos or font files are supplied. Load the free fonts named under Visual direction (the line to load them is there). Use the icon set your stack already has (or simple placeholders), and don't trace the references' illustrations or logos.

## References
### 1. Checkly: Events (`checkly-product-events`)
**Take:** Timeline de eventos com trilho vertical de datas (Today / Oct 21 2026 com icone de calendario), linha vertical fina ligando os eventos, faixa de filtros por tipo com checkbox + bolinha colorida (Failures vermelho, Recoveries verde, Degradations ambar) e estado vazio em small caps (NO EVENTS FOUND). Modelo para a linha do tempo de Lances do match center: trilho forte, filtro por tipo de lance, estado vazio digno.

List view screen, in-app, from a collection scoped “Signed in”, captured 2026-10-22. Pattern: List view · Component: List rows, Checkbox or toggle · State: Populated, Loading

"Events" timeline: a filter strip of checkboxes (Failures with a red dot, Recoveries green, Degradations amber, Test Sessions), then a vertical date rail - "Today" with one bordered event "AI assistant: Screenrove Research ran successfully Oct 22 06:18:54" and "Oct 21 2026" with "NO EVENTS FOUND". The grey spinner at the bottom is the timeline's load-more indicator, which stays on screen.

Observed actions and destinations:
- New → checkly-product-create
- Monitors → checkly-product-monitors
- Heartbeats → checkly-product-heartbeats
- Test sessions → checkly-product-test-sessions
- Reporting → checkly-product-reporting
- Alert channels → checkly-product-alert-channels
- Status pages → checkly-product-status-pages
- Dashboards → checkly-product-dashboards

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/checkly-product-events.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/checkly-product-events.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Checkly; use your content outline.

### 2. Shortcut: Epic detail (`shortcut-product-epic-detail`)
**Take:** Pagina de detalhe: breadcrumb, titulo grande, abas com contadores (Overview, Docs 0, Dependencies, Stories 8, Comments 0, Reports), secoes com cabecalho + Expand, tabela densa com filtros, e rail direito com barra de progresso (13% Completed, 50% In Progress), Details colapsavel (rotulo a esquerda, valor a direita) e Stats colapsavel (rotulo + icone + valor + %). Modelo da estrutura do match center: coluna principal + rail direito com contexto e numeros.

Detail view screen, in-app, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: Detail view · Component: Breadcrumb, Tabs, Table, Progress indicator, Property list · State: Populated

The Q4 epic page: objective › key result › epic breadcrumb, tabs (Overview, Docs, Dependencies, Stories 8, Comments, Reports), Docs and Dependencies sections, a Stories table, and a right rail with a 13% / 50% progress bar, Details (state, objective, team, owner, Oct 5 – Nov 26 2026) and Stats.

Observed actions and destinations:
- My Work → shortcut-product-my-work
- Objectives → shortcut-product-objectives
- Roadmap → shortcut-product-roadmap
- Reports → shortcut-product-reports
- Docs → shortcut-product-docs
- Stories → shortcut-product-board
- Iterations → shortcut-product-iterations
- Epics → shortcut-product-epics

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/shortcut-product-epic-detail.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/shortcut-product-epic-detail.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Shortcut; use your content outline.

### 3. Twenty: Company record (`twenty-product-company-record`)
**Take:** Registro em duas colunas: esquerda, coluna Fields agrupada (General/Business/Contact/System) com rotulo a esquerda e valor a direita, valores vazios em cinza claro; direita, aba Timeline com divisor de mes (October 2026), trilho vertical com nos de icone, tempos relativos a direita e cartao de diff expansivel. Modelo da convivencia Contexto (Sobre o jogo) + Lances lado a lado no desktop.

Detail view screen, in-app, from a collection scoped “Signed in”, captured 2026-10-22. Pattern: Detail view · Component: Property list, Comments or activity feed, Tabs, Breadcrumb · State: Populated

Screenrove Research's full record page with the Fields column on the left and the Timeline tab on the right: two note events ("You updated a related note Kickoff call notes", "You linked a related note…"), the 3-field update diff card and the creation event. Left sidebar (220px, #f9f9f9, no rule): the workspace switcher "S Screenrove R… ⌄" with search and collapse icons, a Home / chat / settings icon row, then a grey "Workspace" label over Companies, People, Opportunities, Tasks, Notes, Dashboards and Workflows, each with a small tinted line icon (blue, red target, green check, orange gear) and 13px Inter labels; the active item sits on a #ebebeb rounded fill.

Observed actions and destinations:
- Companies → twenty-product-companies
- People → twenty-product-people
- Opportunities → twenty-product-opportunities
- Tasks → twenty-product-tasks
- Notes → twenty-product-notes
- Dashboards → twenty-product-dashboard
- Workflows → twenty-product-workflows
- Workspace menu → twenty-product-workspace-menu

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/twenty-product-company-record.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/twenty-product-company-record.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Twenty; use your content outline.

### 4. CodeSandbox: Plan details comparison table (`codesandbox-plan-details`)
**Take:** Tabela de comparacao escura sem bordas externas: coluna de rotulo a esquerda (titulo em negrito + descricao cinza), valores centralizados por coluna, divisores hairline por linha, checks. Modelo para Estatisticas (metrica no meio, casa/fora nas pontas) e para a comparacao lado a lado das escalacoes.

Plan picker screen, a step of the captured flow, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: Plan picker · Component: Feature comparison table · State: Populated

"Plan details": a borderless comparison table with four columns (Build, Pro, Scale, Enterprise) and hairline row dividers. Each row has a white label with a grey description (Members 5 / 20 / 20 / Unlimited; Sandboxes and Devboxes Unlimited; CodeSandbox SDK with green ticks; Concurrent Devboxes 10 / 10 / 250 / Custom; Session Length; Repositories; Virtual machines from 4 vCPUs 8 GB RAM up to 64 vCPUs 128 GB RAM). "Learn more about Sandboxes." links are lime.

Observed actions and destinations:
- Scroll back up and click "Get started for free" → Empty Recent dashboard

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/codesandbox-plan-details.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/codesandbox-plan-details.jpg
Replace all text: the words, prices, plan names and badges in this image belong to CodeSandbox; use your content outline.

### 5. Twenty: My First Dashboard (`twenty-product-dashboard`)
**Take:** Grade de widgets em 2 colunas com borda de 1px e raio 8px; donut com total grande no centro (11 Total) e legenda paginada (< 1/2 > + amostras de cor); grafico de barras com valor no topo de cada barra; widgets com titulo proprio. Modelo para o StatsDonut (total no centro + legenda paginada) e para a grade equilibrada de widgets do match center.

Home or dashboard screen, in-app, from a collection scoped “Signed in”, captured 2026-10-22. Pattern: Home or dashboard · Component: Chart, Card grid, Breadcrumb · State: Populated

The sample dashboard: breadcrumb "Dashboards / My First Dashboard (1/1)" with an "Edit" button, and a two-column grid of white widgets with 1px borders and 8px radius — a "Welcome to your workspace" rich-text card with an inline "Edit" code chip and a blue "our documentation" link, "Deals by Company" (an orange-and-cream donut with "11 Total" and a paged legend), "Pipeline Value by Stage" (stacked mint-green bars New 92k → Customer 118k), "Revenue Timeline" (a pink spike line over dated x-labels), and the tops of "Opportunities by Owner" and "Stock market (Iframe)". Left sidebar (220px, #f9f9f9, no rule): the workspace switcher "S Screenrove R… ⌄" with search and collapse icons, a Home / chat / settings icon row, then a grey "Workspace" label over Companies, People, Opportunities, Tasks, Notes, Dashboards and Workflows, each with a small tinted line icon (blue, red target, green check, orange gear) and 13px Inter labels; the active item sits on a #ebebeb rounded fill.

Observed actions and destinations:
- Companies → twenty-product-companies
- People → twenty-product-people
- Opportunities → twenty-product-opportunities
- Tasks → twenty-product-tasks
- Notes → twenty-product-notes
- Workflows → twenty-product-workflows
- Workspace menu → twenty-product-workspace-menu
- Search → twenty-product-search

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/twenty-product-dashboard.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/twenty-product-dashboard.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Twenty; use your content outline.

### 6. Sentry: Screenrove Research dashboard (`sentry-product-dashboard`)
**Take:** Grade de widgets 3x2 com barra de filtros no topo; cada widget tem titulo proprio e seletor de series (+1 more); estados vazios DENTRO do widget (No data to plot. Try adjusting the filters. / No results found for your query); widget de anel de score (Performance Score, numero grande no centro). Modelo para widgets com ritmo proprio e estados vazios honestos (stats/lineups indisponiveis) sem inventar dado.

Home or dashboard screen, in-app, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: Home or dashboard · Component: Chart, Card grid, Toolbar, Sidebar navigation · State: Populated

The saved six-widget "Screenrove Research" dashboard in light mode: filter bar, "+ Add Widget" and "Edit", and a 3×2 grid of white widget cards (line charts, a table, a yellow score ring), all empty because only the sample error exists.

Observed actions and destinations:
- Issues → sentry-product-issues
- Explore → sentry-product-explore-errors
- Dashboards → sentry-product-dashboards
- Monitors → sentry-product-monitors
- Settings → sentry-product-org-settings
- Dashboards breadcrumb → sentry-product-dashboards
- Command palette: Change Color Theme to Dark → sentry-product-dark-dashboard

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/sentry-product-dashboard.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/sentry-product-dashboard.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Sentry; use your content outline.

## Visual direction
From Linear's product UI: Light workspace.

Fonts (use the free alternatives unless I have a licence):
Observed in Linear's product UI (capture, 2026-09-20):

- **Display and headings, Body and UI:** Inter, free, Google Fonts.
  CSS: `font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;`
- **Monospace:** Berkeley Mono, licensed, not free. Free alternative: **Fira Code** (Google Fonts). Closest measured shape among 12 free mono fonts (next: IBM Plex Mono): x-height 0.53 vs 0.52 em, cap height 0.69 vs 0.68 em, average width 0%.
  CSS: `font-family: "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;` With a licence: `font-family: "Berkeley Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;`

Load the free fonts: `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Fira+Code:wght@400;700&display=swap">` (or in CSS: `@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Fira+Code:wght@400;700&display=swap");`)

Berkeley Mono is licensed, not free. Use the free alternative above unless the user says they have a licence; never download or embed the original font files.

Palette by role (values and names measured; the role and its use line are guidance):
- Page background (The ground most of the page sits on): Canvas lch(99.997 0.5 282)
- Surfaces (Cards, panels, sidebars, bands and inputs that sit on the canvas): Sidebar surface lch(97.94 0.5 282); Subtle fill lch(93.483 0.5 282)
- Headings and strong text (Headlines, titles and the strongest text on the page): Primary text lch(9.794 0 282)
- Secondary text (Labels, captions, metadata and placeholders. One step quieter than body): Secondary text lch(37.776 1.25 282)
- Border or divider (derived, not measured: primary text mixed into the canvas): color-mix(in srgb, lch(9.794 0 282) 12%, lch(99.997 0.5 282))
- Not measured: accent, focus ring, success and error. Choose them from the palette above (or neutral defaults); don't sample them from the screenshots.

Typography (role; size / line height; weight; tracking):
- Base; 16px / 24px; 400; normal
- Compact controls; 12px / normal; 500; normal
- Workspace selector; 13.333px / normal; 400; normal

Layout and components:
- Observed navigation rail is 244 CSS pixels wide at a 2560px viewport.
- Keep persistent navigation separate from the main content and issue properties.
- Dense toolbars and status-grouped rows make space for the actual work.
- Use 8px corners for compact controls; the workspace selector uses 10px.
- Creation forms are overlays; they preserve the current page behind a dimmed backdrop.
- Empty states explain the concept and provide one clear first action.

These values were measured from Linear's live product on 2026-09-20. They are an independent observation, not an official brand guide: use them as a visual language, with your own name, logo and content.

Also: Modo escuro UNICO, paleta azul NS: navy #0A1E33, acento #635BFF, claro #7A73FF, rotulos #9ECBFF, textos #F7F8F8/#D0D6E0/#8A8F98, superficies #0D1738/#0C2E4E/#0F1011. ZERO verde. Inter + Fira Code mono para placar e minutos. Sem copiar marca/logo/texto/cor proprietaria: so layout, ordem e comportamento, identidade NS.

Conflicts resolved:
- Reference 1 (Checkly) has its own look: light, compact console with a white sidebar, pale header bar, thin borders and blue primary actions; full dark theme available (type: Checkly Sans (licensed; free: Inter) for display, Checkly Sans (licensed; free: Inter) for body, ui-monospace for mono). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.
- Reference 2 (Shortcut) has its own look: light: #f8f9fb frame, near-white content card, white cards and modals, indigo primary; a matching dark theme on #0e1520 (type: Inter for display, Inter for body). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.
- Reference 3 (Twenty) has its own look: light (dark available) (type: Inter for display, Inter for body). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.
- Reference 4 (CodeSandbox) has its own look: dark only in the dashboard; the editor offers CodeSandbox Dark / Light and other VS Code themes (type: Inter for display, Inter for body, ui-monospace for mono). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.
- Reference 5 (Twenty) has its own look: light (dark available) (type: Inter for display, Inter for body). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.
- Reference 6 (Sentry) has its own look: light, neutral developer console with a white icon rail, pale grey secondary sidebar, white bordered panels and one violet accent; full dark theme available (type: Rubik for display, Rubik for body, IBM Plex Mono for mono). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.

## Motion to apply (optional)
Interactive parts of these references, matched to entries in the Screenrove motion library. Each has exact timings and working code: call get_motion with its id if you animate that part.
- **List rows:** Reorder list (`interior-reorder-list`): A drag-to-reorder list. The grabbed row lifts (1.02 scale, deeper shadow) and follows the pointer, its neighbours glide out of the way on a stiff spring, and on release it springs into its slot carrying the throw. Rows reorder fully from the keyboard too. Key timing: translateY direct .
- **Checkbox or toggle:** Diff table (`beautifului-diff-table`): An AI-proposed table edit that plays once in two quick beats: removed rows flush red with a strikethrough at 180ms, then an added row grows in green and every changed row becomes a toggle with a scaling include mark before 'Apply N changes'. Key timing: stage 0 → 1 → 2 180ms, then 260ms (STAGE_DELAYS [180, 260]) with setTimeout.
- **Tabs:** Tabs (`interior-tabs`): Folder-style tabs where one raised plateau springs between tabs, the label weight changes without reflow, and the new panel slides 12px in from the direction you moved. Key timing: left, width (layout) 467ms settle with spring(stiffness: 620, damping: 42, mass: 0.35).
- **Table:** Sortable table (`interior-sortable-table`): A table whose rows are absolutely positioned and spring to their new place when a column is sorted, with an 18ms-per-row cascade capped at 8 rows, row dividers that fade out while rows overlap, and a sort arrow that rotates and scales. Key timing: translateY 409ms settle with spring(stiffness: 520, damping: 34, mass: 0.45).

## Putting it together (recommended, not observed)
- Sketch the combined layout first: name the reference behind each region, and drop anything no **Take** line asks for.
- Cover the states the references show (loading), plus error and empty states where relevant.
- Implement accessible labels, keyboard navigation, visible focus and a responsive layout.
- Mock authentication, payments and integrations until real services are configured.
- Report which parts follow a reference and which are your own additions.

The attached images are listed at the top. Do not claim to have inspected an image you did not look at.
