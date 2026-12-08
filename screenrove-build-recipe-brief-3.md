# Reference recipe: Total structural redesign of the New Sports sports news and live scores web app: change the page structure of every route, mobile-first at 390px scaling to desktop.

**Images: 6 of 6 attached to this message**, in this order: plane-get-started, plane-product-home, eventbrite-product-home, craft-product-calendar, medium-product-article-dark, shortcut-activity-panel. Look at them before building.

## What I want to build
Total structural redesign of the New Sports sports news and live scores web app: change the page structure of every route, mobile-first at 390px scaling to desktop.

## Project instructions
Preferred stack: React + Vite + Tailwind, existing codebase at ~/workspace/newsports.
Read the screenshots before implementing. Say briefly which reference supplies each part of the result, then implement and verify it. The references are observed products, not source code.

## How to read this recipe
Each reference contributes one thing, named on its **Take** line. Take structure, content order and behaviour from the references. Take every visual token (colour, type, radius, spacing) from the visual direction section only. Where a reference's own look disagrees with the visual direction, the visual direction wins.

Never copy the references' words. Their headlines, prices, plan names, badges, feature lists and button labels belong to those products, and workspace or account names in the captures ("Screenrove", "Screenrove Research", avatar initials) are test data, not design.

## Your content first
Before building, write a short content outline for what I want to build: the checklist tasks; list items with realistic sample data; the headline, subhead and primary button label; navigation items; tab names; status labels. Use it everywhere a reference shows its own text. Don't invent claims such as ratings, review counts, insurance or customer numbers; leave clearly marked placeholders for them.

## Assets
No icons, illustrations, logos or font files are supplied. Use the icon set your stack already has (or simple placeholders), and don't trace the references' illustrations or logos.

## References
### 1. Plane: Home (`plane-product-home`)
**Take:** app home as widget dashboard — greeting, widget sections, manage widgets

Home or dashboard screen, in-app, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: Home or dashboard · Component: Sidebar navigation, List rows, Card grid, Search input · State: Populated

Workspace Home: greeting with date, Ask Plane AI card, Quicklinks, Recents and Your stickies, with "Manage widgets" top right.

Observed actions and destinations:
- Your work → plane-product-your-work
- Stickies → plane-product-stickies
- Projects → plane-product-projects
- Screenrove Research project → plane-product-work-items
- Wiki → plane-product-wiki
- Settings → plane-product-settings
- Search → plane-product-command-palette
- Inbox → plane-product-inbox

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/plane-product-home.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/plane-product-home.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Plane; use your content outline.

### 2. Plane: Get started home (`plane-get-started`)
**Take:** desktop app shell — 60px icon rail plus 249px sidebar, checklist card

Setup checklist screen, a step of the captured flow, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: Setup checklist, Welcome or completion screen · Component: Sidebar navigation, Checklist, Banner, Primary CTA · State: First run

First landing in the app. A 60px grey rail on the far left (Work, Wiki, AI, Settings) sits beside a 249px white Work sidebar: "New work item", Home, Drafts, Your work, Stickies, a Workspace group (Projects, More) and a Projects tree; a "Try" group (Connect to GitHub, Connect to Slack, Try Plane AI) and a grey "Business trial ends in 13d" pill sit at the bottom. A top bar holds the workspace switcher (blue "SR" tile, "Screenrove Rese..."), a centred Search field, "Get started", inbox, help and the pink avatar. The page greets "Hey Screenrove Test, welcome aboard! 👋" and shows a bordered card: "Your 14-day Business plan trial is live!" with a yellow "Trial ends in 13 days" chip, a blue "Start subscription" and an outlined "Explore Business features" (neither clicked; Plane starts the trial itself and no payment method was added). Below, "Get started" lists checkbox rows: Create a project, Create a work item, Invite team members, Try creating a page, Try Plane AI chat, Link an integration, Create a view, Create a sticky. A "Download Plane for mobile" promo card sits in the sidebar. Plane also seeded a demo project named after the workspace; it was later renamed "Demo Project" (ID DEMO) so the real project could take the name.

Observed actions and destinations:
- Open Projects in the sidebar → Projects
- Open Home → Business trial modal

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/plane-get-started.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/plane-get-started.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Plane; use your content outline.

### 3. Eventbrite: Home feed (`eventbrite-product-home`)
**Take:** feed home — pill search, circular category row, tabs All/For you/Today/This weekend

Home or dashboard screen, in-app, from a collection scoped “Signed in”, captured 2026-10-22. Pattern: Home or dashboard · Component: Top navigation, Search input, Hero, Tabs · State: Populated

Attendee home located in London: pill search bar with location, hero banner, eight circular category icons, 'Browsing events in London' and For you / Today / This weekend tabs. Account label blanked.

Observed actions and destinations:
- Eventbrite home → eventbrite-product-home
- Search events → eventbrite-product-search
- Likes → eventbrite-product-likes
- For you tab → eventbrite-product-search

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/eventbrite-product-home.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/eventbrite-product-home.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Eventbrite; use your content outline.

### 4. Craft: Calendar (`craft-product-calendar`)
**Take:** calendar as vertical day list — date tile plus items in the row

Calendar or timeline view screen, in-app, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: Calendar or timeline view · Component: Sidebar navigation, List rows, Status badge or label, Search input · State: Populated

Calendar as a vertical day list: "Show Previous Days", then a white bordered row for "Oct 21 / Today / Wednesday" (blue-tinted date tile) holding two tasks with grey "Inbox" chips ("Book the research room", "Send interview invites"), and grey 120px date tiles for Oct 22 ("Tomorrow") onwards, with Oct 28–31 grouped. Calendar is selected in the sidebar. No calendar account was connected.

Observed actions and destinations:
- Oct 21, Today → craft-product-daily-note
- All Docs → craft-product-all-docs
- Tasks → craft-product-tasks
- Search → craft-product-search

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/craft-product-calendar.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/craft-product-calendar.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Craft; use your content outline.

### 5. Medium: Story page (dark mode) (`medium-product-article-dark`)
**Take:** dark article — left nav rail, centered serif column, margin notes and progress ticks

Detail view screen, in-app, from a collection scoped “Signed in”, captured 2026-10-22. Pattern: Detail view, Blog or editorial · Component: Comments or activity feed, Sidebar navigation · State: Populated

The same story in dark mode: #171717 canvas, #e5e5e5 Source Serif body at 20/32px, a top highlight shown as a deep green wash with a response count in the margin, a bold underlined PDF link and a three-dot section break before the 'Most writers use AI…' heading.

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

Screenshot: https://screenrove.com/captures/medium-product-article-dark.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/medium-product-article-dark.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Medium; use your content outline.

### 6. Shortcut: My Activity Feed (`shortcut-activity-panel`)
**Take:** activity as right-hand panel — tabs, Today grouping, avatar plus sentence rows

Inbox screen, a step of the captured flow, from a collection scoped “Signed in”, captured 2026-10-21. Pattern: Inbox · Component: Side panel or drawer, Tabs, Comments or activity feed, Avatar · State: Populated, Overlay open

Activity opens a 550px right-hand panel over the board: "My Activity Feed" with a ? icon and close ×, tabs All Activity (active), Comments, Mentions and a gear, then "Today" and rows of avatar + sentence + time ("You added Re-crop marketing hero images to the Iteration Sprint 1: Capture batch 2 · 6:02 pm"), with bold object names and a quoted comment in a bordered box.

Observed actions and destinations:
- Close it and click News → What's New

Measured from the capture (CSS px): screen 1440×900. Component sizes and spacing were not measured: measure them from the attached image, where 1 image px is 1 CSS px. If your viewer shows it smaller than its pixel size, scale your readings back up.

Screenshot: https://screenrove.com/captures/shortcut-activity-panel.jpg (2880×1800 px at 2x: divide by 2 for CSS px)
Attached: the same screen at CSS size (1x, 1440×900): https://screenrove.com/captures/css/shortcut-activity-panel.jpg
Replace all text: the words, prices, plan names and badges in this image belong to Shortcut; use your content outline.

## Visual direction
Use this visual language: Dark mode only, never light. Navy base #0A1E33, deep surfaces #0D1738 and #0C2E4E, single blue accent #635BFF with #7A73FF highlights, text #F7F8F8/#D0D6E0/#8A8F98. Zero green. Inter for UI, Source Serif 4 for article body. This is a sports news and live scores app: the structure must change, not just colors — home starts with live scores hub, news is a dense chronological feed, mobile gets a bottom tab bar, match center is a widget dashboard, article is a reading rail layout, calendar is a vertical day list, admin is a three-column editor.

The references show structure only. Ignore their own colours, type, radii and logos.

## Motion to apply (optional)
Interactive parts of these references, matched to entries in the Screenrove motion library. Each has exact timings and working code: call get_motion with its id if you animate that part.
- **Sidebar navigation:** Collapsible sidebar nav (`beautifului-sidebar-nav`): A workspace sidebar that collapses from 224 to 52px by clipping one fixed-width tree: labels fade and drift 8px left while rows shrink to 36px icon squares, the icons never move, one highlight glides between rows, and the chat search field grows right to left out of its own icon. Key timing: width 280ms with cubic-bezier(0.16, 1, 0.3, 1).
- **Checklist:** Task steps (`interior-task-steps`): A step list for agent or deploy runs: the active step spins a small arc and shimmers its label, completed steps pop a bouncy check badge, and each step's duration fades in only when it finishes. Key timing: opacity, scale 486ms settle, overshoots 14.5% with spring(stiffness: 640, damping: 22, mass: 0.7).
- **Search input:** Search list (`beautifului-search`): A command-style search card with live filtering: newly matched rows fade in, a single highlight glides between results, the clear button fades in with the first character, and the empty state waits for three characters. Key timing: opacity (fade-in) 200ms with ease-out.
- **Tabs:** Tabs (`interior-tabs`): Folder-style tabs where one raised plateau springs between tabs, the label weight changes without reflow, and the new panel slides 12px in from the direction you moved. Key timing: left, width (layout) 467ms settle with spring(stiffness: 620, damping: 42, mass: 0.35).

## Putting it together (recommended, not observed)
- Sketch the combined layout first: name the reference behind each region, and drop anything no **Take** line asks for.
- Cover the states the references show (first run and overlay open), plus loading, error and empty states where relevant.
- Implement accessible labels, keyboard navigation, visible focus and a responsive layout.
- Mock authentication, payments and integrations until real services are configured.
- Report which parts follow a reference and which are your own additions.

The attached images are listed at the top. Do not claim to have inspected an image you did not look at.
