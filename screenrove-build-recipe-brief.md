# Reference recipe: Redesign completo do portal esportivo New Sports (Vite + React + Tailwind): inverter o contraste — seções editoriais em papel claro estilo jornal (canvas branco, texto quase-preto), reservando o azul-marinho escuro para masthead, faixa ao vivo e match center. Masthead de jornal, home editorial com hero tipográfico e grade de cartões variados, placar ao vivo denso, match center com placar gigante, página de matéria em coluna de leitura 680px.

**Images: 6 of 6 attached to this message**, in this order: eraser-dark-dashboard, medium-product-article, wakelet-marketing-home, feedly-marketing-home, mixpanel-product-events, linear-product-projects. Look at them before building.

## What I want to build
Redesign completo do portal esportivo New Sports (Vite + React + Tailwind): inverter o contraste — seções editoriais em papel claro estilo jornal (canvas branco, texto quase-preto), reservando o azul-marinho escuro para masthead, faixa ao vivo e match center. Masthead de jornal, home editorial com hero tipográfico e grade de cartões variados, placar ao vivo denso, match center com placar gigante, página de matéria em coluna de leitura 680px.

## Project instructions
Preferred stack: Vite + React 19 + TypeScript + Tailwind CSS 4.
Read the screenshots before implementing. Say briefly which reference supplies each part of the result, then implement and verify it. The references are observed products, not source code.

## How to read this recipe
Each reference contributes one thing, named on its **Take** line. Take structure, content order and behaviour from the references. Take every visual token (colour, type, radius, spacing) from the visual direction section only. Where a reference's own look disagrees with the visual direction, the visual direction wins.

Never copy the references' words. Their headlines, prices, plan names, badges, feature lists and button labels belong to those products, and workspace or account names in the captures ("Screenrove", "Screenrove Research", avatar initials) are test data, not design.

## Your content first
Before building, write a short content outline for what I want to build: column names and a few sample rows; questions and answers; customer quotes (or clearly marked placeholders); the headline, subhead and primary button label; the empty-state message and its first action; navigation items. Use it everywhere a reference shows its own text. Don't invent claims such as ratings, review counts, insurance or customer numbers; leave clearly marked placeholders for them.

## Assets
No icons, illustrations, logos or font files are supplied. Load the free fonts named under Visual direction (the line to load them is there). Use the icon set your stack already has (or simple placeholders), and don't trace the references' illustrations or logos.

## References
### 1. Feedly: Homepage (News Reader) (`feedly-marketing-home`)
**Take:** hierarquia de leitor de notícias, navegação limpa, manchete grande central, lista com miniatura + título semibold + metadados cinza, um verde para toda ação primária

Public marketing page, captured 2026-10-22. Pattern: Landing page · Component: Hero, Top navigation, Product preview, Logo wall, Primary CTA, Footer, Testimonial · State: Populated

The News Reader landing page: a white header (feedly mark, 'News Reader', Pricing, Resources, Log in, a near-black 'Get started for free'), the centred 48px Aeonik heading 'Take control of your news feed', 'A news reader to follow the news you care about, all in one place', a dark CTA with 'No credit card required', and a desktop-plus-phone preview of Today ringed by floating publication logos. Feature bands follow for sources, newsletters, Google News, saving for later, search, reading anywhere and 'Privacy by default', then a closing CTA and footer. The cookie banner was hidden, not accepted.

Page structure, top to bottom (CSS px):
- Hero: Take control of your news feed (y 0–1500)
- Features: Follow all your favorite sources in one place (y 1500–2387)
- Features: Follow your favorite email newsletters (y 2387–3205)
- Features: Add your Google News feeds (y 3205–4249)
- Features: Save articles of interest for later (y 4249–5067)
- Features: Easily search across all your favorite sources (y 5067–5913)
- Features: Read anywhere (y 5913–6737)
- Security: Privacy by default (y 6737–7393)
- Call to action: Follow all your favorite sources in one place in minutes (y 7393–7865)
- Footer: Products, Resources, Downloads (y 7865–8393)

Measured from the capture (CSS px): page 1440 wide and 8393 tall. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/feedly-marketing-home.jpg (2880×16786 px at 2x: divide by 2 for CSS px)
Attached: the top of the page (above the fold) at CSS size (1x): https://screenrove.com/captures/feedly-marketing-home-thumb.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Feedly; use your content outline.

### 2. Medium: Story page (`medium-product-article`)
**Take:** página de artigo editorial, coluna de leitura 680px, título 42px em negrito, subtítulo cinza, linha do autor, corpo serifado em papel claro

Detail view screen, in-app, from a collection scoped “Signed in”, captured 2026-10-22. Pattern: Detail view, Blog or editorial · Component: Toolbar, Avatar, Sidebar navigation, Top navigation, Banner · State: Populated

A free Medium Blog story in the 680px reading column: topic chips, 42px bold title, grey subtitle, author row with Follow, and the claps/responses/reposts action bar with save, listen, share and more.

Observed actions and destinations:
- Home → medium-product-home
- Library → medium-product-library
- Profile → medium-product-profile
- Stories → medium-product-stories
- Stats → medium-product-stats
- Medium wordmark → medium-product-home
- Search → medium-product-search
- Write → medium-product-editor

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/medium-product-article.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/medium-product-article.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Medium; use your content outline.

### 3. Mixpanel: Events (live event feed) (`mixpanel-product-events`)
**Take:** feed denso ao vivo, selo Updated less than a minute ago, segmentos de data, tabela de eventos com nome tempo e metadados, linhas densas

Table or grid view screen, in-app, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: Table or grid view · Component: Table, Toolbar, Search input, Sidebar navigation · State: Populated

Data › Events: "Events · Updated less than a minute ago" with User / Company tabs, date segments (Today selected), Exclude, Hide Filter, Edit Columns · 6, a disabled Export and "Search events". A SELECT EVENT box (A · All Events, + Add) and collapsed FILTERS, "Showing 100 most recent results of 69.31K matches", then a table of events with an expand chevron, a yellow emoji avatar, Event Name (document shared, document edited, document saved, home screen, document search ...), Time (2 years ago), a violet truncated Distinct ID, City, Country (not set) and Operating System, with a kebab per row.

Observed actions and destinations:
- Project switcher (B2B/SaaS) → mixpanel-product-home
- Create New → mixpanel-product-insights
- Discover → mixpanel-product-discover
- Mixpanel Agent → mixpanel-product-agent
- Events → mixpanel-product-events
- Users → mixpanel-product-users
- Lexicon → mixpanel-product-lexicon
- Session Replay → mixpanel-product-replay

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/mixpanel-product-events.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/mixpanel-product-events.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Mixpanel; use your content outline.

### 4. Eraser: Dark dashboard (`eraser-dark-dashboard`)
**Take:** dashboard escuro para o match center e a faixa ao vivo, fundo escuro, bordas discretas, texto branco, um único acento de cor

Home or dashboard screen, a step of the captured flow, from a collection scoped “Signed in”, captured 2026-10-22. Pattern: Home or dashboard, Table or grid view · Component: Sidebar navigation, Table, Card grid, Tabs · State: Populated

The dashboard in dark mode: #171717 ground, dark-grey sidebar items and quick-start tiles with dim borders, white text, the same blue "Invite" and "New File" buttons and the red "3 of 3 files." bar.

Observed actions and destinations:
- Open "Screenrove Research" → Dark file in Both view

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/eraser-dark-dashboard.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/eraser-dark-dashboard.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Eraser; use your content outline.

### 5. Linear: Projects empty state (`linear-product-projects`)
**Take:** estado vazio, explicação focada + primeira ação + documentação, filtros continuam visíveis

List view screen, in-app, from a collection scoped “Signed in”, captured 2026-09-20. Pattern: List view · Component: Toolbar, Illustration, Primary CTA, Keyboard shortcut hint · State: Empty

A focused explanation pairs a first-project action with documentation; the surrounding filters stay visible.

Observed actions and destinations:
- Search workspace → linear-product-search
- Create new issue → linear-product-new-issue
- My issues → linear-product-my-issues
- Issues → linear-product-issues
- New project → linear-product-new-project

Measured from the capture (CSS px): screen 2560×1204. Captured at a 2560 px-wide viewport, so every size here is CSS px at that width: fixed parts (buttons, rows, inputs, rails) keep their size in a 1440 px layout, while full-width columns and panels get narrower.

Measured from the screenshot (CSS px; measured unless marked approx.):
- Toolbar: height 36 (approx.)
- Primary CTA button: width 196, height 28

For anything not listed, measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/linear-product-projects.jpg (2560×1204 px at 1x, so image px are CSS px)
Replace all text: the words, prices, plan names and badges in this image belong to Linear; use your content outline.

### 6. Wakelet: Homepage (`wakelet-marketing-home`)
**Take:** manchete gigante em tipografia pesada como centro da página

Public marketing page, captured 2026-10-22. Pattern: Landing page · Component: Hero, Top navigation, Card grid, Video, Logo wall, Accordion, Footer, Primary CTA · State: Populated

White header (cyan wordmark, Education dropdown, Business, Personal, Pricing, outlined 'Sign in' and blue 'Sign up' pills). A 72px Poppins headline 'All your content, beautifully organized.' with 'beautifully' set letter by letter in rainbow colours, a grey lead, 'Join a collection' and blue 'Sign up for free!' pills, then a row of saturated use-case tiles (Newsletters, Portfolios, Research, Bookmarking, Trip planning, Collaboration). Below: a 'See how it works.' video, Organize / Collaborate / Present tabs over a product screenshot, a logo strip, alternating feature rows on orange, purple and pink panels, Education and Business cards, a closing CTA band, FAQ and footer.

Page structure, top to bottom (CSS px):
- Hero: All your content, beautifully organized. (y 0–1178)
- Product demo: See how it works. (y 1178–2177)
- Features: Turn disconnected content into something powerful. (y 2177–3879)
- Features: One easy, visual place to collect, create, and share the content that matters. (y 3879–6565)
- Call to action: Start building with Wakelet today. (y 6565–7017)
- FAQ: Frequently asked questions (y 7017–8460)

Measured from the capture (CSS px): page 1440 wide and 8460 tall. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/wakelet-marketing-home.jpg (2880×16920 px at 2x: divide by 2 for CSS px)
Attached: the top of the page (above the fold) at CSS size (1x): https://screenrove.com/captures/wakelet-marketing-home-thumb.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Wakelet; use your content outline.

## Visual direction
From Medium's product UI: White reading canvas with a light left sidebar, sans UI and serif story text; a beta dark mode.

Fonts (use the free alternatives unless I have a licence):
Observed in Medium's product UI (capture, 2026-10-22):

- **Display and headings, Body and UI:** Söhne, licensed, not free. Free alternative: **Roboto** (Google Fonts). Closest measured shape among 56 free sans fonts (next: Geist): x-height 0.53 vs 0.52 em, cap height 0.71 vs 0.72 em, average width -1%.
  CSS: `font-family: "Roboto", system-ui, -apple-system, "Segoe UI", sans-serif;` With a licence: `font-family: "Söhne", "Roboto", system-ui, -apple-system, "Segoe UI", sans-serif;`
- **Accent:** Source Serif 4, free, Google Fonts.
  CSS: `font-family: "Source Serif 4", Georgia, "Times New Roman", serif;`

Load the free fonts: `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&family=Source+Serif+4:wght@400;700&display=swap">` (or in CSS: `@import url("https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&family=Source+Serif+4:wght@400;700&display=swap");`)

Söhne is licensed, not free. Use the free alternatives above unless the user says they have a licence; never download or embed the original font files.

Palette by role (values and names measured; the role and its use line are guidance):
- Page background (The ground most of the page sits on): Canvas #ffffff; Dark canvas #171717
- Surfaces (Cards, panels, sidebars, bands and inputs that sit on the canvas): Search and card fill #f9f9f9; Popover black #242424
- Headings and strong text (Headlines, titles and the strongest text on the page): Ink #242424; Dark text #e5e5e5
- Secondary text (Labels, captions, metadata and placeholders. One step quieter than body): Secondary text #6b6b6b
- Borders and dividers (Hairlines, card and input outlines, dividers. Thin and quiet): Hairline #f2f2f2
- Actions and accents (The primary button, links and the brand accent. Use sparingly: one primary action per view): Play Games pill #191919
- Selected and active states (The current nav item, a selected row, focus and selection): Highlight wash #e8f3e8; Text selection #306ed1
- Decorative (Illustration, avatars, charts and gradients. Not for text or controls): Medium green (Publish, Select, checks) #1a8917; Offer yellow #ffc118; Member star #fcbd16; Avatar pink #f03e7a
- Not measured: focus ring and error. Choose them from the palette above (or neutral defaults); don't sample them from the screenshots.

Typography (role; size / line height; weight; tracking):
- Story title (Söhne); 42px / 52px; 700; -0.462px
- Story subtitle; 22px / 28px; 400; normal
- Story body (Source Serif); 20px / 32px; 400; -0.06px
- Feed card title; 24px / 30px; 700; -0.384px
- Feed subtitle; 16px / 20px; 400; normal
- Sidebar item; 16px / 24px; 400; normal
- Byline and meta; 13px / 20px; 400; normal
- Editor title (legacy); 42px / 52.5px; 400; normal
- Editor body (legacy); 21px / 33.18px; 400; -0.063px

Layout and components:
- 57px header (wordmark, 240px grey pill search, Play Games, Write, bell, 32px avatar) over a 240px left sidebar with a right hairline.
- Main column is 680px (x 316 to 996 on the feed, x 500 to 1180 on a story) with a 343px right rail separated by a hairline from x 1072.
- Story rows: meta line, 24px bold title, grey subtitle, counts row, 160×107 thumbnail at the right, 1px hairline between rows.
- The editor drops the sidebar: a 1032px header and a 700px writing column starting at x 370.
- Modals are white, square-cornered panels (540 to 900px wide) on a 50% grey scrim with an X top right.
- Pills: green #1a8917 Publish/Select, black Create/Done/New list, 1px outlined Follow/Cancel; all fully rounded.
- Topic chips are outlined pills tinted per group (blue, olive, pink) that fill with the tint when selected.
- Text selection shows a black pill menu (Highlight, Respond, Share | Private note) in the reader and a black icon toolbar (B, i, link, T, T, quote, note) in the editor.
- The + insert control rotates to an X and fans out green outlined circular buttons.
- Save is a bookmark that fills black and opens a checklist popover of lists with lock icons and a green 'Create new list' link.
- Tabs are plain 14 to 16px text with a 1px black underline on the active one over a full-width hairline.
- First-run coach marks are small black tooltips with an 'Okay, got it' link.

These values were measured from Medium's live product on 2026-10-22. They are an independent observation, not an official brand guide: use them as a visual language, with your own name, logo and content.

Conflicts resolved:
- Reference 1 (Feedly) has its own look: white page, black Aeonik headings, near-black CTAs and soft mint panels (type: Aeonik (licensed; free: Red Hat Display) for display, Inter for body, Merriweather for accent). Keep its section order and content structure; replace its colours, type, radii and logos with the tokens above.
- Reference 3 (Mixpanel) has its own look: light, with Auto / Dark / Light appearance (type: Apercu (licensed; free: Red Hat Display) for display, Apercu (licensed; free: Red Hat Display) for body, Apercu Mono (licensed; free: JetBrains Mono) for mono). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.
- Reference 4 (Eraser) has its own look: light, white and hairline-grey workspace with one blue accent; optional near-black dark mode (type: Inter for display, Inter for body, ui-monospace for mono). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.
- Reference 5 (Linear) has its own look: light workspace (type: Inter for display, Inter for body, Berkeley Mono (licensed; free: Fira Code) for mono). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.
- Reference 6 (Wakelet) has its own look: off-white Poppins pages with rainbow-lettered hero words, pastel gradient bands and saturated orange, purple, pink and green use-case tiles; blue pill CTAs (type: Poppins for display, Poppins for body). Keep its section order and content structure; replace its colours, type, radii and logos with the tokens above.

## Motion to apply (optional)
Interactive parts of these references, matched to entries in the Screenrove motion library. Each has exact timings and working code: call get_motion with its id if you animate that part.
- **Logo wall:** Logo marquee (`interior-logo-marquee`): An endless logo strip that drifts at 44px/s and coasts to a stop (exponential ease, 190ms time constant) when you hover or focus it, then picks up again the same way; a keyboard-focused logo glides into view. Key timing: translateX 44px/s × drift rate, continuous with linear (integrated per frame).
- **Primary CTA:** Pill button press (`beautifului-button`): Beautiful UI's pill button atom: a 0.96 press scale and colour or opacity hovers on one 150ms ease-out, across primary, secondary, ghost, accent, success and quiet variants. Key timing: scale 150ms with cubic-bezier(0, 0, 0.2, 1).
- **Avatar:** Presence avatars (`interior-presence-avatars`): An overlapping avatar stack where people who join pop in from scale 0.86, leavers shrink out, everyone slides to their new slot, the rail width springs with them, and a +N chip absorbs overflow. Key timing: opacity, scale 409ms settle with spring(stiffness: 520, damping: 34, mass: 0.45).
- **Sidebar navigation:** Collapsible sidebar nav (`beautifului-sidebar-nav`): A workspace sidebar that collapses from 224 to 52px by clipping one fixed-width tree: labels fade and drift 8px left while rows shrink to 36px icon squares, the icons never move, one highlight glides between rows, and the chat search field grows right to left out of its own icon. Key timing: width 280ms with cubic-bezier(0.16, 1, 0.3, 1).

## Putting it together (recommended, not observed)
- Sketch the combined layout first: name the reference behind each region, and drop anything no **Take** line asks for.
- Cover the states the references show (empty), plus loading and error states where relevant.
- Implement accessible labels, keyboard navigation, visible focus and a responsive layout.
- Mock authentication, payments and integrations until real services are configured.
- Report which parts follow a reference and which are your own additions.

The attached images are listed at the top. Do not claim to have inspected an image you did not look at.
