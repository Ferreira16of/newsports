# Reference recipe: Redesign the whole New Sports sports portal (live scores app) after sofascore.com structure: dense match rows with a slide-over match summary instead of a generic expanded block, date navigation strip, grouped live lists, filter sheet, notification sheet, widget rails. Portuguese (pt-BR) UI, real ESPN data only, no invented scores.

**Images: 6 of 6 attached to this message**, in this order: plane-list-populated, superthread-product-list, todoist-product-upcoming, wrike-product-dashboard, airbnb-product-filters, surveymonkey-product-notifications. Look at them before building.

## What I want to build
Redesign the whole New Sports sports portal (live scores app) after sofascore.com structure: dense match rows with a slide-over match summary instead of a generic expanded block, date navigation strip, grouped live lists, filter sheet, notification sheet, widget rails. Portuguese (pt-BR) UI, real ESPN data only, no invented scores.

## Project instructions
Preferred stack: React + Vite + Tailwind CSS.
Read the screenshots before implementing. Say briefly which reference supplies each part of the result, then implement and verify it. The references are observed products, not source code.

## How to read this recipe
Each reference contributes one thing, named on its **Take** line. Take structure, content order and behaviour from the references. Take every visual token (colour, type, radius, spacing) from the visual direction section only. Where a reference's own look disagrees with the visual direction, the visual direction wins.

Never copy the references' words. Their headlines, prices, plan names, badges, feature lists and button labels belong to those products, and workspace or account names in the captures ("Screenrove", "Screenrove Research", avatar initials) are test data, not design.

## Your content first
Before building, write a short content outline for what I want to build: field labels, placeholders and help text; list items with realistic sample data; the options to choose between; the empty-state message and its first action; navigation items; tab names. Use it everywhere a reference shows its own text. Don't invent claims such as ratings, review counts, insurance or customer numbers; leave clearly marked placeholders for them.

## Assets
No icons, illustrations, logos or font files are supplied. Use the icon set your stack already has (or simple placeholders), and don't trace the references' illustrations or logos.

## References
### 1. Plane: Work items list, populated (`plane-list-populated`)
**Take:** dense flat list rows — ID mono at left, bold title, status/priority/date/label chips aligned right, hairline dividers; model for the match row v2 (minute, teams, score, chips)

List view screen, a step of the captured flow, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: List view · Component: Sidebar navigation, List rows, Status badge or label, Toolbar, Breadcrumb, Avatar · State: Populated

Nine work items in the flat list layout, newest first: SR-9 "Publish palette tokens to the library" (Backlog, None, Design tokens), SR-8 "Fix missing hotspots on product screens" (Backlog, Low), SR-7 "Write the batch 2 coverage report" (Backlog, red Urgent, Nov 03, 2026), SR-6 "Tag screens with the pattern taxonomy" (Todo, Low, Oct 30), SR-5 "Review dark-mode captures" (Todo, High, Oct 26 - 28), SR-4 "Measure type scale on marketing pages" (Todo, Medium, Marketing and Design tokens labels), SR-3 "Compare depth with Mobbin" (In Progress, Medium), SR-2 "Capture Plane onboarding screens" (green Done) and SR-1. Each row is 48px with a 1px divider; properties are 24px outlined chips with 6px corners, and labels show a coloured dot (blue Sign-up, orange Marketing, green Product screens, purple Design tokens). Unset fields stay as grey placeholders ("Start date", "Due date"). Eight items were added after the first.

Observed actions and destinations:
- Click the board icon in the layout switcher → Populated board
- Click the filter icon → Priority filter menu
- Click "Display" → Display properties menu

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/plane-list-populated.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/plane-list-populated.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Plane; use your content outline.

### 2. Superthread: Board as a list (`superthread-product-list`)
**Take:** grouped collapsible sections with count (Backlog 2, To do 3), one row per item with tag chip and date right, '+ Add card' row at group end; model for live groups by competition and admin ManageTable groups

List view screen, in-app, from a collection scoped “Signed in”, captured 2026-10-22. Pattern: List view · Component: List rows, Status badge or label, Sidebar navigation, Toolbar · State: Populated

The board's List layout: grouped, collapsible status sections with one row per card, tag, priority and date aligned right.

Observed actions and destinations:
- Notifications → superthread-product-notifications
- Capture pipeline board → superthread-product-board
- Screenrove Research space → superthread-product-space
- Search → superthread-product-search
- Free plan → superthread-product-plans
- Measure type scale row → superthread-product-card
- Layout → superthread-product-timeline

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/superthread-product-list.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/superthread-product-list.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Superthread; use your content outline.

### 3. Todoist: Upcoming (`todoist-product-upcoming`)
**Take:** month picker, week strip Sun-Sat with today in a badge, day groups 'Oct 2 · Today · Friday' with items, empty days shown as group header only; model for the date navigation strip and the vertical day list

Calendar or timeline view screen, in-app, from a collection scoped “Signed in”, captured 2026-10-02. Pattern: Calendar or timeline view · Component: Sidebar navigation, List rows, Date picker, Status badge or label · State: Populated

Upcoming: an 'October 2026' month picker, previous / Today / next controls and a week strip (Sun 27 to Sat 3) with today's date in a red badge. Day groups ('Oct 2 · Today · Friday', 'Oct 3 · Tomorrow · Saturday', then empty days) each end with an Add task row; the timed task shows '10 AM' in amber with an alarm icon.

Observed actions and destinations:
- Inbox → todoist-product-inbox
- Today → todoist-product-today
- More: Filters & Labels → todoist-product-filters-labels
- Screenrove Research project → todoist-product-project-list
- Add task → todoist-product-quick-add
- Account menu: Settings → todoist-product-settings

Measured from the capture (CSS px): screen 1440×900.

Measured from the screenshot (CSS px; measured unless marked approx.):
- List rows: height 59, gap down 0 (2 on screen)

For anything not listed, measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/todoist-product-upcoming.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/todoist-product-upcoming.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Todoist; use your content outline.

### 4. Airbnb: Filters overlay (`airbnb-product-filters`)
**Take:** centered filter modal with sections, icon tiles, 3-way segmented control, histogram slider, footer with Clear all + primary 'Show N places'; model for the live filters sheet on mobile (competition + status)

Filter builder screen, in-app, from a collection scoped “Public demo”, captured 2026-09-21. Pattern: Filter builder, Search · Component: Top navigation, Modal dialog, Choice cards, Tabs, Chart, Form fields, Primary CTA, Segmented control · State: Overlay open

A centred sheet over the dimmed results: Recommended-for-you tiles, a Type of place segmented control (Any type, Room, Entire home), Price range, and a footer with Clear all and "Show 1,000+ places". No filter was applied.

**Check this reference:** the Take line names carousel, but this screen's tags and notes don't show it. Treat that part as your own design.

Observed actions and destinations:
- Close filters → airbnb-product-results
- Show places → airbnb-product-results

Measured from the capture (CSS px): screen 1440×900.

Measured from the screenshot (CSS px; measured unless marked approx.):
- Modal dialog panel: width 568, height 820

For anything not listed, measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/airbnb-product-filters.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/airbnb-product-filters.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Airbnb; use your content outline.

### 5. SurveyMonkey: Notification Center (`surveymonkey-product-notifications`)
**Take:** 360px notification center sheet sliding from the right over a dimmed page, title + empty state with illustration, explanation and link; model for the bell opening a notifications sheet instead of navigating away

Inbox screen, in-app, from a collection scoped “Signed in”, captured 2026-10-22. Pattern: Inbox · Component: Side panel or drawer, Illustration · State: Empty, Overlay open

The bell opens a 360px white Notification Center sheet over a dimmed home: an empty state of six line icons with green accents, 'Watch the bell for updates' and 'We'll notify you about new activity on your surveys or account. Learn more'.

Observed actions and destinations:
- Close → surveymonkey-product-surveys

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/surveymonkey-product-notifications.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/surveymonkey-product-notifications.jpg
Replace all text: the words, prices, plan names and badges in this image belong to SurveyMonkey; use your content outline.

### 6. Wrike: My dashboard (`wrike-product-dashboard`)
**Take:** big-number stat cards on top (5 / 0 / 2), two-column widget grid with title + count, rows with avatar chip + title + status + date right, honest empty widget state; model for the home right rail and the highlights column

Home or dashboard screen, in-app, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: Home or dashboard · Component: Card grid, List rows, Toolbar, Status badge or label, Sidebar navigation · State: Populated

Auto-created personal dashboard: KPI cards (5 tasks, 0 overdue, 2 completed) and list widgets for active projects, this week's tasks, overdue tasks (empty) and pending approvals.

**Check this reference:** the Take line names avatar, but this screen's tags and notes don't show it. Treat that part as your own design.

Observed actions and destinations:
- Search → wrike-product-search
- Inbox → wrike-product-inbox
- Whiteboards → wrike-product-whiteboards
- Request forms → wrike-product-request-forms
- Space settings → wrike-product-space-settings
- Calendar → wrike-product-calendar
- Projects dashboard → wrike-product-projects-dashboard
- Screenrove Research project → wrike-product-board

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/wrike-product-dashboard.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/wrike-product-dashboard.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Wrike; use your content outline.

## Visual direction
Use this visual language: Dark-only blue identity is replaced by a THREE-THEME system (light / dark / system) for this redesign: dark keeps the existing navy #0A1E33 with accent #635BFF and zero green; light is the same NS blue identity on white/blue-grey surfaces. Use the project's own tokens, not the references' colors. Dense rows ~56px, 1px dividers, 12-16px padding, 16-24px gaps between blocks. Inter for UI, Fira Code mono for scores/minutes/numbers.

The references show structure only. Ignore their own colours, type, radii and logos.

## Motion to apply (optional)
Interactive parts of these references, matched to entries in the Screenrove motion library. Each has exact timings and working code: call get_motion with its id if you animate that part.
- **List rows:** Reorder list (`interior-reorder-list`): A drag-to-reorder list. The grabbed row lifts (1.02 scale, deeper shadow) and follows the pointer, its neighbours glide out of the way on a stiff spring, and on release it springs into its slot carrying the throw. Rows reorder fully from the keyboard too. Key timing: translateY direct .
- **Modal dialog:** Modal (`interior-modal`): An accessible dialog whose backdrop fades in over 200ms while the panel rises 12px from scale 0.96 on a firm spring, then leaves faster: 150ms ease-in to scale 0.98 and 6px down. Key timing: opacity 200ms with cubic-bezier(0.23, 1, 0.32, 1).
- **Sidebar navigation:** Collapsible sidebar nav (`beautifului-sidebar-nav`): A workspace sidebar that collapses from 224 to 52px by clipping one fixed-width tree: labels fade and drift 8px left while rows shrink to 36px icon squares, the icons never move, one highlight glides between rows, and the chat search field grows right to left out of its own icon. Key timing: width 280ms with cubic-bezier(0.16, 1, 0.3, 1).
- **Avatar:** Presence avatars (`interior-presence-avatars`): An overlapping avatar stack where people who join pop in from scale 0.86, leavers shrink out, everyone slides to their new slot, the rail width springs with them, and a +N chip absorbs overflow. Key timing: opacity, scale 409ms settle with spring(stiffness: 520, damping: 34, mass: 0.45).

## Putting it together (recommended, not observed)
- Sketch the combined layout first: name the reference behind each region, and drop anything no **Take** line asks for.
- Cover the states the references show (overlay open and empty), plus loading and error states where relevant.
- Implement accessible labels, keyboard navigation, visible focus and a responsive layout.
- Mock authentication, payments and integrations until real services are configured.
- Report which parts follow a reference and which are your own additions.

The attached images are listed at the top. Do not claim to have inspected an image you did not look at.
