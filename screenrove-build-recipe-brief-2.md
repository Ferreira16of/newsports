# Reference recipe: Redesign do portal esportivo New Sports (pt-BR) em modo escuro único com paleta azul sobre navy: home editorial com hero tipográfico, placar ao vivo denso, match center rico, página de matéria editorial, tabelas de classificação e notificações.

**Images: 6 of 8 attached to this message**, in this order: feedly-marketing-home (“Features: Follow all your favorite sources in one place”), medium-product-article, sentry-product-dark-dashboard, posthog-dark-dashboard, linear-marketing-home (“Hero: The product development system for teams and agents”), stripe-marketing-home (“Hero: Financial infrastructure to grow your revenue”). Not attached: call get_screen_image for screenId "feedly-marketing-home" with section 3; screenId "stripe-marketing-home" with section 17. Look at them before building.

## What I want to build
Redesign do portal esportivo New Sports (pt-BR) em modo escuro único com paleta azul sobre navy: home editorial com hero tipográfico, placar ao vivo denso, match center rico, página de matéria editorial, tabelas de classificação e notificações.

## Project instructions
Preferred stack: Vite + React 19 + TypeScript + Tailwind.
Read the screenshots before implementing. Say briefly which reference supplies each part of the result, then implement and verify it. The references are observed products, not source code.

## How to read this recipe
Each reference contributes one thing, named on its **Take** line. Take structure, content order and behaviour from the references. Take every visual token (colour, type, radius, spacing) from the visual direction section only. Where a reference's own look disagrees with the visual direction, the visual direction wins.

Never copy the references' words. Their headlines, prices, plan names, badges, feature lists and button labels belong to those products, and workspace or account names in the captures ("Screenrove", "Screenrove Research", avatar initials) are test data, not design.

## Your content first
Before building, write a short content outline for what I want to build: column names and a few sample rows; customer quotes (or clearly marked placeholders); the headline, subhead and primary button label; navigation items; customer logos (placeholders). Use it everywhere a reference shows its own text. Don't invent claims such as ratings, review counts, insurance or customer numbers; leave clearly marked placeholders for them.

## Assets
No icons, illustrations, logos or font files are supplied. Load the free fonts named under Visual direction (the line to load them is there). Use the icon set your stack already has (or simple placeholders), and don't trace the references' illustrations or logos.

## References
### 1. Sentry: Dashboard in dark mode (`sentry-product-dark-dashboard`)
**Take:** dark dashboard system — plum-grey dark canvas, widget grid with bordered cards, one violet accent, sidebar icon rail

Home or dashboard screen, in-app, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: Home or dashboard · Component: Chart, Card grid, Toolbar, Sidebar navigation · State: Populated

The same dashboard in Sentry's dark theme: #23202b sidebar, a slightly lighter plum-grey canvas and cards, a solid violet Dashboards rail tile, muted purple-grey borders, off-white text and the yellow Performance Score ring. The Dashboards sidebar also gained a "Starred Dashboards" group (AI Agents Overview, Backend Overview, Web Vitals).

Observed actions and destinations:
- Issues → sentry-product-issues
- Explore → sentry-product-explore-errors
- Monitors → sentry-product-monitors
- Settings → sentry-product-org-settings
- Command palette: Change Color Theme to Light → sentry-product-dashboard

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/sentry-product-dark-dashboard.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/sentry-product-dark-dashboard.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Sentry; use your content outline.

### 2. PostHog: Dark mode dashboard (`posthog-dark-dashboard`)
**Take:** dark dashboard with blue line charts, 'Last refreshed' + Refresh control, card titles with colored left-border accent, dense table under charts

Home or dashboard screen, a step of the captured flow, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: Home or dashboard · Component: Chart, Table, Toolbar · State: Populated

The Screenrove Research dashboard in dark mode: charcoal tiles with lighter borders, the area charts in deep blue and purple fills, the Growth accounting bars in dark royal blue, retention cells in deep purple and navy, and the "+ Add" button turned solid yellow with dark text.

Observed actions and destinations:
- Open Feature flags → Dark mode feature flags

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/posthog-dark-dashboard.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/posthog-dark-dashboard.jpg
Replace all text: the words, prices, plan names and badges in this image belong to PostHog; use your content outline.

### 3. Linear: Homepage (`linear-marketing-home`)
**Take:** dark hero with huge white left-aligned headline, grey subhead, minimal top nav, live product UI preview framed below the hero

Public marketing page, captured 2026-09-20. Pattern: Landing page · Component: Top navigation, Hero, Product preview, Logo wall, Illustration, Testimonial, Primary CTA, Footer · State: Populated

Near-black marketing system with precise typography and product-faithful UI demos. Frames Linear as the product development system for teams and agents — intake → planning → AI → ship — before the closing CTA.

Page structure, top to bottom (CSS px):
- Hero: The product development system for teams and agents (y 0–490)
- Product demo: Faster app launch (y 490–1330)
- Logos: Powering the companies building the future (y 1330–1540)
- Features: A new species of product tool (y 1540–2500)
- Features: Intake and integrations (y 2500–3770)
- Features: Planning and monitoring (y 3770–5010)
- Features: AI and automations (y 5010–6250)
- Features: Build, review, and ship (y 6250–7480)
- Resources: Changelog (y 7480–8180)
- Testimonials: Customer quotes (y 8180–8920)
- Call to action: Built for the future. Available today. (y 8920–9466)
- Footer (y 9466–9960)

Measured from the capture (CSS px): page 1440 wide and 9960 tall; the “Hero: The product development system for teams and agents” section runs from y 0 to 490 (490 tall).

Measured from the screenshot (CSS px; measured unless marked approx.):
- Top navigation bar: height 72
- Hero content: width 785 (approx.), height 190 (approx.)
- Primary CTA button: width 71, height 32

For anything not listed, measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/linear-marketing-home.jpg (2880×19920 px at 2x: divide by 2 for CSS px)
Attached: the “Hero: The product development system for teams and agents” section, cropped at CSS size (1x): https://screenrove.com/captures/sections/linear-marketing-home-s0.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Linear; use your content outline.

### 4. Stripe: Homepage (`stripe-marketing-home`)
**Take:** two-tone headline (dark first line, blue second part), live stat line above the hero, vivid blue primary CTA, logo strip below the hero

Public marketing page, captured 2026-09-24. Pattern: Landing page · Component: Hero, Product preview, Card grid, Logo wall, Primary CTA, SSO buttons, Top navigation, Footer · State: Populated

A white hero with a large animated ribbon gradient on the right, a live "Global GDP running on Stripe" counter and two-tone headline, then a scrolling customer-logo strip. Product bento cards with UI mockups, a statistics band over an animated fan graphic, enterprise and startup case studies, a dark navy developer section, a news carousel, a "Book of the week" card and a large footer.

Page structure, top to bottom (CSS px):
- Hero: Financial infrastructure to grow your revenue (y 0–690)
- Logos (y 690–765)
- Features: Flexible solutions for every business model (y 765–3000)
- Banner: Building the economic infrastructure for AI (y 3000–3510)
- Stats: The backbone of global commerce (y 3510–4540)
- Use cases: Powering businesses of all sizes (y 4540–4730)
- Enterprise: Transform your enterprise with agile financial infrastructure (y 4730–5920)
- Resources: Realise value faster with dedicated experts (y 5920–6256)
- Use cases: Build a foundation for your startup (y 6256–7442)
- Use cases: Make your SaaS platform a complete financial system (y 7442–8510)
- Testimonials: With Stripe, we have a global technology partner (y 8510–9022)
- Integrations: Reliable, extensible infrastructure for every stack (y 9022–9334)
- …

Measured from the capture (CSS px): page 1440 wide and 14631 tall; the “Hero: Financial infrastructure to grow your revenue” section runs from y 0 to 690 (690 tall); the “Call to action: Ready to get started?” section runs from y 13148 to 13526 (378 tall).

Measured from the screenshot (CSS px; measured unless marked approx.):
- Hero content: width 920 (approx.), height 366 (approx.)
- Primary CTA button: width 141, height 48
- Top navigation bar: height 76
- SSO buttons: width 212, height 48

For anything not listed, measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/stripe-marketing-home.jpg (2880×29262 px at 2x: divide by 2 for CSS px)
Attached: the “Hero: Financial infrastructure to grow your revenue” section, cropped at CSS size (1x): https://screenrove.com/captures/sections/stripe-marketing-home-s0.jpg
Attached: the “Call to action: Ready to get started?” section, cropped at CSS size (1x): https://screenrove.com/captures/sections/stripe-marketing-home-s17.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Stripe; use your content outline.

### 5. Feedly: Homepage (News Reader) (`feedly-marketing-home`)
**Take:** news reader home — centered headline, feed list rows with thumbnail left + source + title + summary, source identity chips

Public marketing page, captured 2026-10-22. Pattern: Landing page · Component: Hero, Top navigation, Product preview, Logo wall, Primary CTA, Footer, Testimonial · State: Populated

The News Reader landing page: a white header (feedly mark, 'News Reader', Pricing, Resources, Log in, a near-black 'Get started for free'), the centred 48px Aeonik heading 'Take control of your news feed', 'A news reader to follow the news you care about, all in one place', a dark CTA with 'No credit card required', and a desktop-plus-phone preview of Today ringed by floating publication logos. Feature bands follow for sources, newsletters, Google News, saving for later, search, reading anywhere and 'Privacy by default', then a closing CTA and footer. The cookie banner was hidden, not accepted.

**Check this reference:** the Take line names list rows and status badge or label, but this screen's tags and notes don't show them. Treat those parts as your own design.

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

Measured from the capture (CSS px): page 1440 wide and 8393 tall; the “Features: Follow all your favorite sources in one place” section runs from y 1500 to 2387 (887 tall); the “Features: Add your Google News feeds” section runs from y 3205 to 4249 (1044 tall). Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/feedly-marketing-home.jpg (2880×16786 px at 2x: divide by 2 for CSS px)
Attached: the “Features: Follow all your favorite sources in one place” section, cropped at CSS size (1x): https://screenrove.com/captures/sections/feedly-marketing-home-s1.jpg
Attached: the “Features: Add your Google News feeds” section, cropped at CSS size (1x): https://screenrove.com/captures/sections/feedly-marketing-home-s3.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Feedly; use your content outline.

### 6. Medium: Story page (`medium-product-article`)
**Take:** article page — topic pills, huge bold title, grey subtitle, author row with Follow pill, action bar with counts, big hero image, reading progress

Detail view screen, in-app, from a collection scoped “Signed in”, captured 2026-10-22. Pattern: Detail view, Blog or editorial · Component: Toolbar, Avatar, Sidebar navigation, Top navigation, Banner · State: Populated

A free Medium Blog story in the 680px reading column: topic chips, 42px bold title, grey subtitle, author row with Follow, and the claps/responses/reposts action bar with save, listen, share and more.

**Check this reference:** the Take line names hero, but this screen's tags and notes don't show it. Treat that part as your own design.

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

## Visual direction
From Linear's marketing UI: Dark editorial.

Fonts (use the free alternatives unless I have a licence):
Observed in Linear's marketing UI (live page, 2026-10-31):

- **Display and headings, Body and UI:** Inter (CSS name "Inter Variable"), free, Google Fonts. Measured: letter-spacing -1.408px at 64px (-0.022em) (display); font-feature-settings: "cv01", "ss03" (display); letter-spacing -0.165px at 15px (-0.011em) (body); font-feature-settings: "cv01", "ss03" (body).
  CSS: `font-family: "Inter Variable", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;`
- **Monospace:** Berkeley Mono, licensed, not free. Free alternative: **Fira Code** (Google Fonts). Closest measured shape among 12 free mono fonts (next: IBM Plex Mono): x-height 0.53 vs 0.52 em, cap height 0.69 vs 0.68 em, average width 0%. Measured: letter-spacing -0.182px at 12px (-0.015em).
  CSS: `font-family: "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;` With a licence: `font-family: "Berkeley Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;`

Load the free fonts: `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;510&family=Fira+Code&display=swap">` (or in CSS: `@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;510&family=Fira+Code&display=swap");`)

Berkeley Mono is licensed, not free. Use the free alternative above unless the user says they have a licence; never download or embed the original font files.

Palette by role (values and names measured; the role and its use line are guidance):
- Page background (The ground most of the page sits on): Canvas #08090a
- Surfaces (Cards, panels, sidebars, bands and inputs that sit on the canvas): Surface #0f1011
- Headings and strong text (Headlines, titles and the strongest text on the page): Primary text #f7f8f8
- Secondary text (Labels, captions, metadata and placeholders. One step quieter than body): Secondary text #d0d6e0; Muted text #8a8f98
- Actions and accents (The primary button, links and the brand accent. Use sparingly: one primary action per view): Accent #5e6ad2
- Border or divider (derived, not measured: primary text mixed into the canvas): color-mix(in srgb, #f7f8f8 16%, #08090a)
- Not measured: focus ring, success and error. Choose them from the palette above (or neutral defaults); don't sample them from the screenshots.

Typography (role; size / line height; weight; tracking):
- Hero; 64px / 64px; 510; −1.408px
- Section heading; 48px / 48px; 510; −1.056px
- Body; 16px / 24px; 400; normal
- Navigation; 13px / 19.5px; 400; normal

Layout and components:
- Large uninterrupted dark surfaces; use product imagery as the main visual proof.
- Use restrained contrast between the canvas and raised sections.
- Observed navigation controls: 32px high, 12px horizontal padding and pill corners.
- Pair concise feature headings with detailed, high-fidelity product examples.
- Use bright neutral text for the strongest actions; reserve purple for selective emphasis.
- Observed demo controls use 8px corner radii and compact 13px labels.

These values were measured from Linear's live product on 2026-09-20. They are an independent observation, not an official brand guide: use them as a visual language, with your own name, logo and content.

Also: DARK MODE ONLY, single dark theme, no light mode and no light paper. Base is the project's own navy #0A1E33. Accent is vivid blue #635BFF (Stripe primary, measured) with lighter #7A73FF on dark surfaces; sky blue #9ECBFF for small labels. Deep navy surface #0D1738 and card blue #0C2E4E (both Stripe, measured). Text #F7F8F8, secondary #D0D6E0, muted #8A8F98 (Linear, measured). NO green anywhere: the old neon green #6EFF3F and dark green #177a24 are removed. Live indicator stays red (semantic). White NS monogram logo on navy.

Conflicts resolved:
- Reference 1 (Sentry) has its own look: light, neutral developer console with a white icon rail, pale grey secondary sidebar, white bordered panels and one violet accent; full dark theme available (type: Rubik for display, Rubik for body, IBM Plex Mono for mono). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.
- Reference 2 (PostHog) has its own look: light, warm off-white app with a grey-olive sidebar, white bordered cards, orange accents and 3D-edged buttons (type: RoundHog (licensed; free: Varela Round) for display, RoundHog (licensed; free: Varela Round) for body, ui-monospace for mono). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.
- Reference 4 (Stripe) has its own look: light editorial with gradient accents (type: Söhne (licensed; free: Roboto) for display, Söhne (licensed; free: Roboto) for body, Source Code Pro for mono). Keep its section order and content structure; replace its colours, type, radii and logos with the tokens above.
- Reference 5 (Feedly) has its own look: white page, black Aeonik headings, near-black CTAs and soft mint panels (type: Aeonik (licensed; free: Red Hat Display) for display, Inter for body, Merriweather for accent). Keep its section order and content structure; replace its colours, type, radii and logos with the tokens above.
- Reference 6 (Medium) has its own look: white reading canvas with a light left sidebar, sans UI and serif story text; a beta dark mode (type: Söhne (licensed; free: Roboto) for display, Söhne (licensed; free: Roboto) for body, Source Serif 4 for accent). Keep its layout and behaviour; replace its colours, type, radii and logos with the tokens above.

## Motion to apply (optional)
Interactive parts of these references, matched to entries in the Screenrove motion library. Each has exact timings and working code: call get_motion with its id if you animate that part.
- **Sidebar navigation:** Collapsible sidebar nav (`beautifului-sidebar-nav`): A workspace sidebar that collapses from 224 to 52px by clipping one fixed-width tree: labels fade and drift 8px left while rows shrink to 36px icon squares, the icons never move, one highlight glides between rows, and the chat search field grows right to left out of its own icon. Key timing: width 280ms with cubic-bezier(0.16, 1, 0.3, 1).
- **Chart:** Sliding number (`motion-primitives-sliding-number`): Each digit is a column of 0-9 that rolls to its new value on a light spring (stiffness 280, damping 18, mass 0.3), with tabular numerals so the number never changes width. Key timing: digit value (0-9) 352ms (settles; looks done at ~190ms) with spring(stiffness: 280, damping: 18, mass: 0.3).
- **Table:** Sortable table (`interior-sortable-table`): A table whose rows are absolutely positioned and spring to their new place when a column is sorted, with an 18ms-per-row cascade capped at 8 rows, row dividers that fade out while rows overlap, and a sort arrow that rotates and scales. Key timing: translateY 409ms settle with spring(stiffness: 520, damping: 34, mass: 0.45).
- **Card grid:** Filter grid (`interior-filter-grid`): A filterable card grid in a fixed-height box: removed cards drop out of the flow at once and fade to 0.98 in 140ms, survivors glide to their new cells on a softer spring, new cards fade up from 0.97, and the active filter chip has a sliding thumb with an inverted label. Key timing: opacity, scale 140ms with cubic-bezier(0.4, 0, 1, 1).

## Putting it together (recommended, not observed)
- Sketch the combined layout first: name the reference behind each region, and drop anything no **Take** line asks for.
- Cover loading, error and empty states where relevant.
- Implement accessible labels, keyboard navigation, visible focus and a responsive layout.
- Mock authentication, payments and integrations until real services are configured.
- Report which parts follow a reference and which are your own additions.

The attached images are listed at the top. Do not claim to have inspected an image you did not look at.
