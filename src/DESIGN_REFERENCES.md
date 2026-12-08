# Referências de design — New Sports (ScreenRove)

Consultadas em 2026-12-08 via ScreenRove (https://screenrove.com/mcp).
As telas são referências de **layout, hierarquia e comportamento** — não foi copiado
marca, logo, nome, texto ou cor proprietária de nenhum produto. A identidade do
New Sports (azul-marinho #0A1E33, verde neon #6EFF3F, quase-preto #050505) é própria.
Os produtos podem ter mudado desde a data de captura.

## 1. Feedly — Homepage (News Reader)
- **ID:** `feedly-marketing-home`
- **Produto:** Feedly
- **Captura:** 2026-10-22
- **URL:** https://screenrove.com/feedly/marketing/feedly-marketing-home
- **O que foi aproveitado:** hierarquia editorial de leitor de notícias — navegação
  superior limpa com marca à esquerda e ações à direita; manchete grande central;
  lista "Today" com miniatura à esquerda + fonte + título + resumo; separação clara
  entre destaque principal e lista secundária. Inspira a Home (manchete + lista
  numerada) e a lista de notícias.

## 2. Mixpanel — Events (live event feed)
- **ID:** `mixpanel-product-events`
- **Produto:** Mixpanel
- **Captura:** 2026-10-21
- **URL:** https://screenrove.com/mixpanel/product/mixpanel-product-events
- **O que foi aproveitado:** feed ao vivo denso — barra de ferramentas com segmentos
  de data (Today / Yesterday / 7D...), selo "Updated less than a minute ago",
  tabela de eventos com colunas nome / tempo / identificador e linha por evento.
  Inspira a faixa AO VIVO, a página Ao Vivo (segmentos por competição + busca),
  o calendário (segmentos Hoje/Ontem/Amanhã) e a linha do tempo de eventos da
  partida (minuto + ícone + descrição + placar no momento do lance).

## 3. Wakelet — Homepage
- **ID:** `wakelet-marketing-home`
- **Produto:** Wakelet
- **Captura:** 2026-10-22
- **URL:** https://screenrove.com/wakelet/marketing/wakelet-marketing-home
- **O que foi aproveitado:** manchete gigante em tipografia pesada como elemento
  central da página e faixa de cartões coloridos por coleção abaixo dela.
  Inspira a tipografia forte da home (títulos em caixa alta, peso 800/900) e o
  grid de cartões de notícias — adaptado para a paleta NS (sem o arco-íris do
  Wakelet; o acento é o verde neon sobre o azul-marinho).

## 4. Levas 2–3 — redesign (build_recipe, 2026-12-08)

`build_recipe` com as 6 telas abaixo; imagens 1x conferidas antes de construir.
Nada foi copiado além de layout, hierarquia e comportamento; cores, tipos e
textos são da identidade NS (navy #0A1E33, neon #6EFF3F, quase-preto #050505).

| Tela | Captura | O que foi aproveitado |
|---|---|---|
| `feedly-marketing-home` (Feedly) | 2026-10-22 | Manchete 48px central; lista com miniatura + título semibold + metadados cinza; um verde para toda ação primária |
| `medium-product-article` (Medium) | 2026-10-22 | Coluna de leitura 680px, título 42px em negrito, subtítulo cinza, linha do autor; corpo serifado |
| `mixpanel-product-events` (Mixpanel) | 2026-10-21 | Feed denso ao vivo: selo "Updated less than a minute ago", segmentos, tabela densa nome/tempo/metadados |
| `eraser-dark-dashboard` (Eraser) | 2026-10-22 | Dashboard escuro: fundo #171717, bordas discretas, texto branco, um único acento de cor |
| `linear-product-projects` (Linear) | 2026-09-20 | Estado vazio: explicação focada + primeira ação + documentação; filtros visíveis |
| `wakelet-marketing-home` (Wakelet) | 2026-10-22 | Manchete gigante 72px em tipografia pesada como centro da página |

Medidas usadas: Feedly 48px (hero), Medium 680px / 42px (coluna e título),
Wakelet 72px (manchete), Linear CTA 196×28 (referência de proporção do botão
primário de estado vazio). Fontes de marca das referências são licenciadas:
as alternativas gratuitas medidas são Red Hat Display (display) e
Source Serif 4 (corpo de matéria), servidas em bundle local via Fontsource.

## Buscas realizadas
- `search_screens` q="sports news homepage" (22 resultados parciais)
- `search_screens` q="live scores" (379 resultados)
- `search_screens` q="news feed list view" (1737 resultados)
- `build_recipe` com as 3 telas acima + `get_screen_image` (preview) em cada uma.

O catálogo ScreenRove não tem produtos esportivos dedicados; as referências
escolhidas foram as mais próximas em padrão (leitor de notícias, feed ao vivo,
coleções de conteúdo).

## 5. Redesign completo — inversão de contraste (2026-12-08)

O redesign anterior (seção 4) foi tímido: trocou fonte e detalhes, mas manteve
o mesmo esqueleto escuro. Desta vez o contraste foi invertido de verdade:
seções editoriais em papel claro, navy escuro só no masthead, na faixa ao
vivo e no match center. Brief completo em
`screenrove-build-recipe.json` (atualizado) e
`screenrove-build-recipe-brief.md` (texto do `build_recipe`).

**Novas buscas (2026-12-08):**
- `search_screens` q="sports news homepage newspaper" (22 resultados parciais)
- `search_screens` q="live scores scoreboard match list" (6 resultados parciais)
- `search_screens` q="editorial article page reading" (25 resultados, 1 exato)
  — achado novo: `medium-marketing-home` (home editorial do Medium), citada
  aqui como referência adicional, fora do `build_recipe` de 6 telas.

**`build_recipe` refeito** com as mesmas 6 telas, agora com objetivo explícito
de inversão de contraste e `style: medium`. Imagens 1x conferidas visualmente
antes de construir: Feedly (manchete 48px + lista Today), Medium (coluna 680px,
título 42px, byline, barra de ações), Mixpanel (feed denso, "Updated less than
a minute ago", segmentos, tabela), Wakelet (manchete 72px) e Eraser (dashboard
escuro #171717, um único acento).

**Direção visual medida (Medium, captura 2026-10-22):** canvas branco,
texto quase-preto #242424, secundário #6b6b6b, hairline #f2f2f2, coluna de
leitura 680px, título de matéria 42px/52px peso 700, subtítulo 22px/28px,
corpo serifado 20px/32px, título de cartão de feed 24px/30px peso 700,
byline/meta 13px/20px, abas como texto simples com underline de 1px no ativo
sobre hairline. Fontes de marca são licenciadas; as alternativas gratuitas
medidas são Red Hat Display (display) e Source Serif 4 (corpo), já servidas
em bundle local via Fontsource. O papel NS é #f4f6f2 (token existente) e o
acento continua o neon #6EFF3F sobre navy #0A1E33 — identidade própria, não
copiada das referências.

**O que cada referência fornece no redesign:**
- Feedly → home editorial: manchete central + lista com miniatura e metadados.
- Medium → página de matéria em papel claro (680px, serifa, byline) e lista de
  notícias em linhas de feed (meta, título 24px, subtítulo cinza, miniatura à
  direita, hairline entre linhas); abas do match center como texto com
  underline.
- Mixpanel → placar ao vivo denso: selo "atualizado há X s", segmentos por
  competição, linhas densas com minuto em destaque.
- Eraser → match center e faixa ao vivo em navy escuro, bordas discretas, um
  único acento de cor.
- Linear → estados vazios com explicação + ação (sem bloco morto de
  placeholder quando há só 1 matéria: a seção some).
- Wakelet → hero tipográfico gigante da home (72px) como centro da página.

O catálogo segue sem produtos esportivos; placar, match center e minuto a
minuto foram desenhados a partir do modelo de dados do New Sports.

## 6. Rodada 2 — modo escuro único, paleta azul (2026-12-08)

**Mudança de direção do Anthony (vale acima das seções 1–5):** o site passa
a ser **modo escuro padrão e único** — não há modo claro nem alternância.
O papel claro #f4f6f2 do redesign anterior **sai** e o fundo volta a ser
escuro, mas como um escuro azul bem desenhado (não o #050505 genérico de
antes). O **verde sai de tudo**: o neon #6EFF3F e o verde escuro
`--color-leaf: #177a24` são removidos de onde estavam. O acento passa a
ser **azul**, escolhido a partir das referências medidas abaixo. O navy
#0A1E33 continua como base (é azul). O monograma NS branco continua como
logo principal (`logo-ns-white.png`) — funciona sobre navy escuro.

### 6.1 Paleta azul — valores exatos (todos medidos no ScreenRove)

| Token | Valor | Origem medida |
|---|---|---|
| `--color-bg` (fundo base) | `#0A1E33` | Navy NS, mantido |
| `--color-bg-deep` (fundo profundo: masthead, rodapé, faixa ao vivo) | `#0D1738` | Stripe, "Dark section" (home) |
| `--color-surface-blue` (cartão/painel azul) | `#0C2E4E` | Stripe, "Custom plan card" (pricing) |
| `--color-surface` (painel de dados neutro) | `#0F1011` | Linear, marketing surface |
| `--color-accent` (ação primária, links, ativo) | `#635BFF` | Stripe, "Primary pill" |
| `--color-accent-light` (acento sobre superfícies escuras, hover) | `#7A73FF` | Stripe mobile-preview dark theme (visível na captura, ao lado de Brand `#343146`) |
| `--color-accent-label` (rótulos/kickers pequenos sobre escuro) | `#9ECBFF` | Sentry, "Sky blue" |
| `--color-accent-alt` (seleção, links secundários) | `#5E6AD2` | Linear, accent (sobre canvas `#08090A`) |
| `--color-text` | `#F7F8F8` | Linear, primary text |
| `--color-text-secondary` | `#D0D6E0` | Linear, secondary text |
| `--color-text-muted` | `#8A8F98` | Linear, muted text |
| `--color-border` | `color-mix(in srgb, #F7F8F8 16%, <fundo>)` | Derivado do Linear (borda = texto primário 16% sobre canvas) |
| AO VIVO (ponto/status) | vermelho semântico | Não é cor de marca; o verde não pode voltar nem aqui |

**Removidos:** `#6EFF3F` (neon verde) e `#177a24` (`--color-leaf`) — de
todos os componentes, tokens, gráficos e estados. Vitórias/positivos em
tabelas passam a usar tons de azul/branco, nunca verde.

**Tipografia medida (Linear, marketing):** Inter para display/corpo/UI —
hero 64px/64px peso 510, tracking −1.408px; seção 48px/48px peso 510;
corpo 16px/24px peso 400; navegação 13px/19.5px. Mono: Fira Code
(alternativa gratuita ao Berkeley Mono, licenciado). O corpo de matéria
segue em Source Serif 4 (alternativa gratuita medida na rodada anterior,
já em bundle local via Fontsource); Red Hat Display (display da rodada
anterior) segue disponível, mas a direção medida desta rodada é Inter.

### 6.2 O que foi explorado nesta rodada

- `list_products`: categorias `news`, `sports`, `media`, `publishing`,
  `entertainment`, `magazine` — o catálogo não tem essas categorias
  (só "media" casou por substring com "Marketing & social media", 3
  produtos: Linktree, Stripo, Metricool). Buscas por `q`: `news` 0,
  `sports` 0, `newspaper` 0, `magazine` 0, `media` 5, `editorial` 15.
  Categorias varridas: "Consumer & community" (6 produtos) e
  "Video & audio" (8 produtos). Nenhum produto esportivo, de notícias
  ou de jornal existe no catálogo (ver §6.5).
- `search_screens`: **24 buscas** — sports news homepage (22),
  live scores (379), match center (614), sports app (2092), news app
  mobile (102), editorial (176), magazine (148), breaking news (101),
  scores app (2093), fantasy sports (6), newspaper homepage (293),
  sports stats (129), live blog (474), push notifications (576),
  standings table (1370), sports homepage (299), match detail (1276),
  league table (1368), news homepage hero (253), sports feed (512),
  dark dashboard (2890), dark mode app (3026), pattern blog-content
  (30), pattern home-dashboard + q="dark" (165). A busca por palavra é
  ruidosa (ex.: "sports app" devolve telas de edição de vídeo); os
  achados úteis vieram de "dark dashboard", "league table" (achou
  `neon-dark-tables`), "push notifications" e dos filtros por pattern.
- **13 telas inspecionadas em imagem 1x de verdade**; 12 escolhidas.
  `mermaid-chart-dark-dashboard` foi inspecionada e descartada (acento
  rosa, cartões de preview brancos — menos transferível que os outros
  dashboards escuros).
- `get_design`: Sentry, PostHog, Stripe e Linear (fontes, cores e
  medidas acima).
- `build_recipe` com 6 telas (Sentry, PostHog, Linear home, Stripe
  home, Feedly home, Medium article), `style: linear`,
  `styleNotes` com a direção escuro-único/azul/sem-verde. Brief em
  `screenrove-build-recipe-brief-2.md`, JSON em
  `screenrove-build-recipe-2.json`. O brief traz ainda 4 motions
  medidas da biblioteca do Screenrove: sidebar colapsável
  (`beautifului-sidebar-nav`, 280ms), número deslizante
  (`motion-primitives-sliding-number`, mola 280/18/0.3), tabela
  ordenável (`interior-sortable-table`, cascata 18ms/linha) e grade
  filtrável (`interior-filter-grid`, 140ms).

### 6.3 As 12 referências escolhidas (todas com imagem 1x inspecionada)

| # | Tela | Produto | Captura | URL |
|---|---|---|---|---|
| 1 | `sentry-product-dark-dashboard` | Sentry | 2026-10-21 | https://screenrove.com/sentry/product/sentry-product-dark-dashboard |
| 2 | `posthog-dark-dashboard` | PostHog | 2026-10-21 | https://screenrove.com/posthog/flows#posthog-dark-dashboard |
| 3 | `amplitude-dark-dashboard` | Amplitude | 2026-10-21 | https://screenrove.com/amplitude/flows#amplitude-dark-dashboard |
| 4 | `neon-dark-tables` | Neon | 2026-10-21 | https://screenrove.com/neon/flows#neon-dark-tables |
| 5 | `linear-marketing-home` | Linear | 2026-09-20 | https://screenrove.com/linear/marketing/linear-marketing-home |
| 6 | `stripe-marketing-home` | Stripe | 2026-09-24 | https://screenrove.com/stripe/marketing/stripe-marketing-home |
| 7 | `stripe-mobile-preview` | Stripe | 2026-09-24 | https://screenrove.com/stripe/flows#stripe-mobile-preview |
| 8 | `medium-marketing-home` | Medium | 2026-10-22 | https://screenrove.com/medium/marketing/medium-marketing-home |
| 9 | `feedly-marketing-home` | Feedly | 2026-10-22 | https://screenrove.com/feedly/marketing/feedly-marketing-home |
| 10 | `mixpanel-product-events` | Mixpanel | 2026-10-21 | https://screenrove.com/mixpanel/product/mixpanel-product-events |
| 11 | `medium-product-article` | Medium | 2026-10-22 | https://screenrove.com/medium/product/medium-product-article |
| 12 | `loom-product-notifications` | Loom | 2026-11-16 | https://screenrove.com/loom/product/loom-product-notifications |

Os produtos podem ter mudado desde a captura. Nada foi copiado além de
layout, hierarquia e comportamento; cores, tipos e textos são da
identidade NS (agora azul sobre navy) — os valores de acento acima são
inspiração medida, não marca copiada.

**O que cada uma ensina (observado na imagem):**
- **Sentry dark dashboard** — canvas escuro ameixa-acinzentado com
  sidebar `#23202b`, grade de widgets em cartões com borda sutil, um
  único acento (violeta), anel de score amarelo, grupo "Starred
  Dashboards" na sidebar. Ensina o sistema de superfícies escuras do
  NS: masthead/painéis em `#0D1738`/`#0C2E4E` sobre o navy, bordas
  discretas, um só acento azul.
- **PostHog dark dashboard** — cartões escuros com borda clara, gráficos
  de linha em azul profundo e roxo, barras em azul royal, "Last
  refreshed 2 hours ago" + botão Refresh, título de cartão com barra
  lateral colorida (azul/verde/roxo), tabela densa abaixo dos gráficos,
  botão "+ Add" âmbar. Ensina o placar ao vivo: selo "atualizado há X s"
  + refresh, gráficos/linhas em azul, barra lateral de cor no cartão da
  competição, tabela densa de jogos.
- **Amplitude dark dashboard** — fundo quase-preto, gráfico de linha
  azul sobre grade fina, donut multicolorido com total no centro
  ("18.5k"), barra de filtros (Filter By: Daily / Default / Timezone /
  Add Filter), botões azuis "Analyze"/"Share", banner rosa de demo no
  topo. Ensina filtros do Ao Vivo e o donut de estatísticas do match
  center (posse, chutes) com total no centro; banner superior vira a
  faixa de breaking news azul.
- **Neon dark tables** — fundo preto puro, tabela densa em tipo pequeno
  com rótulos de tipo de coluna ("id serial", "title text", "status
  text"), toolbar com troca de visualização, "126ms" de tempo de
  consulta, paginação "1 – 7 of 7", botão verde "Connect" (estrutura,
  não a cor). Ensina a tabela de classificação: colunas densas com
  rótulo de tipo, tempo de atualização em ms, paginação compacta,
  toolbar com alternância grade/lista.
- **Linear home** — fundo `#08090A`, manchete branca gigante alinhada à
  esquerda (~64px, tracking apertado), subhead cinza, nav mínima com
  botão branco "Sign up", e abaixo do hero um preview do produto em
  moldura arredondada com brilho na borda (sidebar + detalhe + painel
  de agente). Ensina o hero do NS: manchete editorial enorme em branco
  sobre navy + placar ao vivo real emoldurado logo abaixo do hero, como
  prova do produto.
- **Stripe home** — manchete em dois tons (primeira linha azul-marinho
  escura, resto em azul acinzentado, "your revenue" em índigo), linha de
  estatística viva acima do hero ("Global GDP running on Stripe:
  1.72871719%"), CTA primário índigo `#635BFF`, faixa de logos abaixo
  do hero, gradiente varrendo a lateral. Ensina: manchete NS em dois
  tons (branco + azul `#7A73FF`), linha de dado vivo acima do hero
  ("N jogos ao vivo agora"), CTA azul `#635BFF`, faixa de competições
  abaixo do hero.
- **Stripe mobile preview (dark theme)** — painel de tema com Dark
  selecionado e swatches com hex visível: Brand `#343146`, Accent
  `#7A73FF`, Website background `#343146`; celular com cartão navy
  escuro, preço grande em branco, linhas de item com valores à direita,
  selo de desconto, botão preto. É a fonte medida do acento `#7A73FF`
  sobre escuro e do padrão mobile: placar e matéria no celular como
  cartão navy com valores grandes em branco e azul.
- **Medium home** — fundo creme, headline serifada gigante "Human
  stories & ideas", colagem de ilustração à direita, CTA pill preto,
  rodapé em hairline com links. Ensina (adaptado ao escuro): headline
  editorial serifada em branco com palavra em azul, colagem/arte à
  direita do hero, rodapé com identidade (links + edição/data).
- **Feedly home** — manchete central 48px, subhead, CTA pill navy,
  depois o produto: lista "Today" com miniatura à esquerda + fonte +
  título + resumo, abas Me/Explore, preview mobile ao lado, logos de
  fontes flutuando. Ensina a lista de notícias do NS: linha de feed com
  miniatura, fonte, título e resumo; abas por competição; miniatura
  mobile.
- **Mixpanel events** — "Updated less than a minute ago" ao lado do
  título, segmentos de data (Custom/Today/Yesterday/7D/30D/3M/6M/12M),
  "Showing 100 most recent results of 69.31K matches", tabela densa
  com ícone + nome + tempo + ID em link azul + cidade + país + SO,
  linhas expansíveis. Ensina a página Ao Vivo e a linha do tempo de
  eventos da partida: minuto em destaque, ícone do lance, placar no
  momento, segmentos por competição.
- **Medium article** — pílulas de tópico com "+", título 42px em
  negrito, subtítulo cinza, avatar + autor + pill "Follow" + "7 min
  read · Sep 18, 2026", barra de ações (5.8K palmas, 147 comentários,
  42 reposts, salvar, ouvir, compartilhar), imagem grande, faixa
  amarela de oferta no topo, ticks de progresso de leitura na borda
  direita. Ensina a matéria NS no escuro: chapéu/kicker em azul
  `#9ECBFF`, título grande, linha fina, byline com tempo de leitura,
  barra de ações com contadores, progresso de leitura lateral, faixa
  superior azul para breaking news.
- **Loom notifications** — painel lateral direito com abas (Overview /
  Shared with me / Comments), estado vazio com ilustração + título +
  explicação + CTAs, seção "Continue watching" com cartão em destaque.
  Ensina notificações do NS (painel com abas por tipo: gols, início de
  jogo, notícias) e estados vazios com explicação + ação — sem bloco
  morto de placeholder.

### 6.4 Direção para implementação (resumo)

Modo escuro único; navy `#0A1E33` como chão, `#0D1738` para masthead/
rodapé/faixa ao vivo, `#0C2E4E`/`#0F1011` para cartões e painéis; acento
`#635BFF` (e `#7A73FF` sobre escuro); texto `#F7F8F8`/`#D0D6E0`/
`#8A8F98`; borda = branco 16% sobre o fundo. Hero tipográfico estilo
Linear (64px, branco, palavra em azul) com o placar ao vivo emoldurado
abaixo; feed de notícias estilo Feedly; Ao Vivo estilo Mixpanel +
PostHog (selo de atualização, segmentos, tabela densa); match center
estilo Sentry/Amplitude (grade de widgets, donut com total no centro);
classificação estilo Neon (tabela densa, rótulos de coluna, tempo em
ms); matéria estilo Medium adaptada ao escuro (kicker azul, pull quote,
"leia também", progresso de leitura); notificações estilo Loom (painel
com abas, estados vazios com ação). Motions medidas no brief: número
deslizante para o placar, tabela ordenável com cascata para a
classificação, grade filtrável para as seções. Detalhes e lista
priorizada em
`~/workspace/goals/new-sports-no-ar/files/melhoria-design-screenrove-2.md`.

### 6.5 O que NÃO foi encontrado (e como contornar)

- **Nenhum produto esportivo no catálogo** (ESPN, Sofascore, FotMob,
  OneFootball, 365Scores, Flashscore, ge, UOL Esporte: ausentes).
  `list_products` q="sports" retorna 0; q="news" 0; q="newspaper" 0;
  q="magazine" 0; não existem categorias news/sports/media/publishing.
  As buscas "live scores" (379), "match center" (614), "fantasy
  sports" (6) e "sports feed" (512) devolvem telas de SaaS sem relação
  (edição de vídeo, analytics, dashboards) — o termo casa por palavra
  solta, não por padrão esportivo.
- **Contorno:** os padrões esportivos (placar, minuto, eventos,
  classificação, escalação) continuam desenhados a partir do modelo de
  dados do NS, vestidos com os padrões genéricos medidos aqui: feed
  ao vivo denso (Mixpanel/PostHog), tabela densa (Neon), dashboard de
  widgets (Sentry/Amplitude), lista editorial (Feedly/Medium).
  Nenhuma referência esportiva foi inventada.

## 7. Rodada 3 — redesign TOTAL: mudança de estrutura (2026-12-08)

As rodadas 1–2 trocaram a pele (cores, fontes, fundo) mantendo o mesmo
esqueleto: masthead de jornal → hero de matéria → painel de placar →
grade de cartões → notas → calendário → rodapé. Esta rodada troca o
ESQUELETO: o site deixa de ser um jornal e passa a ser um **app de
placares e notícias**. Paleta e tokens NÃO mudam (ver §6.1); o que muda
é a ordem das seções, o desenho dos componentes e a navegação — por
rota, em `~/workspace/goals/new-sports-no-ar/files/redesign-total-especificacao.md`.

### 7.1 O que foi explorado nesta rodada

- **`search_screens`: 21 buscas** focadas em padrões estruturais (nº de
  resultados entre parênteses): bottom navigation mobile app (1286),
  mobile app tab bar (1517), live scores app (135), match center live
  (52), live blog feed (44), news feed mobile app (215), standings
  table league (1370), home dashboard widgets grid (1291), calendar
  schedule day view (474), article reading page (237), duolingo mobile
  app (74), product hunt mobile (134), settings preferences page
  (2140), content editor three columns (658), activity feed panel
  (234), mobile home feed (201), sidebar rail navigation (2344),
  onboarding checklist setup (956), iphone app bottom tabs (731),
  mobile navigation bar (913), ios app home screen (596). A busca por
  palavra continua ruidosa — "sports app" e "match center" devolvem
  SaaS sem relação. Os achados vieram de "home dashboard widgets
  grid", "calendar schedule day view", "activity feed panel" e
  "settings preferences page".
- **`list_tags`**: vocabulário usado para filtrar (patterns
  `home-dashboard`, `list-view`, `blog-content`, `setup-checklist`;
  components `sidebar-nav`, `tabs`, `side-panel`, `toolbar`).
- **11 telas inspecionadas em imagem 1x de verdade** (não só notas de
  texto); 1 extra usada só pelas notas (Todoist).
- **`build_recipe`** com 6 telas (Plane home, Plane get-started,
  Eventbrite home, Craft calendar, Medium article dark, Shortcut
  activity), com a direção escuro-único/azul/sem-verde e a tese
  estrutural registrada no brief. Arquivos:
  `~/workspace/newsports/screenrove-build-recipe-3.json` (retorno
  completo) e `~/workspace/newsports/screenrove-build-recipe-brief-3.md`
  (texto do brief). Motions medidas no brief: sidebar colapsável
  (`beautifului-sidebar-nav`, 280ms), checklist (`interior-task-steps`),
  busca (`beautifului-search`, 200ms), abas (`interior-tabs`, 467ms).
- Documentação completa da especificação em
  `~/workspace/goals/new-sports-no-ar/files/redesign-total-especificacao.md`.

### 7.2 As 11 referências novas — o que cada uma ensina em termos de ESTRUTURA

Os produtos podem ter mudado desde a data de captura. As telas são
referência de layout, ordem e comportamento — não foi copiado marca,
logo, texto ou cor proprietária de ninguém.

### 1. Plane — Home
- **ID:** `plane-product-home` · **Captura:** 2026-10-21 ·
  **URL:** https://screenrove.com/plane/product/plane-product-home
- **O que a imagem mostra:** rail de ícones à esquerda (Work, Wiki, AI,
  Settings) + sidebar de 249px (Work: New work item, Home, Drafts, Your
  work, Stickies; Workspace; Projects) + conteúdo central com saudação
  ("Good afternoon, …" + data/hora), seções de widgets ("Ask Plane AI"
  em cartão largo, "Quicklinks" em 3 cartões, "Recents" como lista com
  tempo relativo, "Your stickies") e "Manage widgets" no canto superior
  direito.
- **O que ensina em ESTRUTURA:** home como dashboard de widgets —
  saudação compacta, seções empilhadas com ritmos diferentes, lista de
  recentes com tempo relativo, controle de widgets no topo.
- **Aplicação no NS →** Home (`/`): saudação compacta no lugar da
  `edition-line`; conteúdo em seções de widgets (hub ao vivo, círculos,
  feed, próximos jogos); rail direito de widgets no desktop.

### 2. Plane — Get started home
- **ID:** `plane-get-started` · **Captura:** 2026-10-21 ·
  **URL:** https://screenrove.com/plane/flows#plane-get-started
- **O que a imagem mostra:** o mesmo shell (rail 60px + sidebar 249px +
  top bar com busca central), saudação de boas-vindas, cartão de trial
  com chip e dois CTAs, e abaixo um cartão "Get started" com checklist
  de passos com checkbox (Create a project, Create a work item, Invite
  team members, …). Na sidebar, um cartão "Download Plane for mobile".
- **O que ensina em ESTRUTURA:** o shell de app em si (rail + sidebar +
  top bar com busca) e o checklist de primeiros passos como cartão com
  linhas de checkbox.
- **Aplicação no NS →** Shell global (`App.tsx`): rail + sidebar
  colapsável no desktop, top bar com busca; checklist "Comece por aqui"
  em `/meus-times` quando vazio.

### 3. Eventbrite — Home feed
- **ID:** `eventbrite-product-home` · **Captura:** 2026-10-22 ·
  **URL:** https://screenrove.com/eventbrite/product/eventbrite-product-home
- **O que a imagem mostra:** busca em pill no topo com ações de ícone à
  direita (Create, Updates, Likes, Tickets, avatar), banner hero,
  fileira de 8 ícones circulares (Music, Nightlife, Performing &
  Visual Arts, Holidays, Dating, Hobbies, Business, Food & Drink),
  linha "Browsing events in London" e abas All / For you / Today /
  This weekend, depois o título de seção "Recommendations for you".
- **O que ensina em ESTRUTURA:** categorias como fileira de círculos
  rolável + abas de contexto (Todos / Para você / Hoje / Este fim de
  semana) como filtro principal, antes de qualquer lista.
- **Aplicação no NS →** Home e `/noticias`: fileira de círculos de
  competição/categoria + abas de tempo; a busca em pill vira a
  `SearchPalette`.

### 4. Craft — Calendar
- **ID:** `craft-product-calendar` · **Captura:** 2026-10-21 ·
  **URL:** https://screenrove.com/craft/product/craft-product-calendar
- **O que a imagem mostra:** calendário como **lista vertical de dias**:
  link "Show Previous Days" no topo, depois uma fileira por dia — tile
  de data à esquerda ("Oct 21 / Today / Wednesday", com tint azul no
  dia atual) + os itens do dia dentro da fileira; dias vazios aparecem
  como fileiras só com o tile (Oct 22 "Tomorrow" em diante), e dias
  distantes se agrupam (Oct 28–31).
- **O que ensina em ESTRUTURA:** calendário não precisa ser grade de
  mês — uma lista de dias com tile de data escala do mobile ao desktop
  e mostra dias vazios sem buraco visual.
- **Aplicação no NS →** `/calendario`: lista vertical de dias com tile
  de data + jogos como linhas densas; dias vazios colapsados;
  "Mostrar dias anteriores" / "Carregar mais dias".

### 5. Medium — Story page (dark mode)
- **ID:** `medium-product-article-dark` · **Captura:** 2026-10-22 ·
  **URL:** https://screenrove.com/medium/product/medium-product-article-dark
- **O que a imagem mostra:** a mesma matéria em modo escuro: canvas
  `#171717`, corpo em Source Serif 20/32px, nav lateral esquerda
  (Home, Library, Profile, Stories, Stats, Following), top bar com
  busca em pill, destaque de trecho com wash escuro e contagem de
  respostas na margem direita, ticks de progresso de leitura na borda
  direita, link em negrito sublinhado e quebra de seção com três
  pontos.
- **O que ensina em ESTRUTURA:** matéria com trilhos — nav à esquerda,
  coluna de leitura centrada, margem direita para contagem/interação e
  ticks de progresso na borda (não barra no topo).
- **Aplicação no NS →** `/noticias/:slug`: trilho "Neste texto" +
  ticks de progresso (desktop), mini-header fixo, ações em trilho
  vertical, pull quote como breakout de largura total.

### 6. Shortcut — My Activity Feed
- **ID:** `shortcut-activity-panel` · **Captura:** 2026-10-21 ·
  **URL:** https://screenrove.com/shortcut/flows#shortcut-activity-panel
- **O que a imagem mostra:** um painel de 550px à direita sobre o
  quadro: título "My Activity Feed" com ? e ×, abas All Activity /
  Comments / Mentions + engrenagem, agrupador "Today" e linhas de
  avatar + frase (objeto em negrito) + hora à direita; comentários
  aparecem como citação dentro de caixa com borda.
- **O que ensina em ESTRUTURA:** atividade como painel lateral com
  abas por tipo, agrupador de data e linhas avatar + frase + hora.
- **Aplicação no NS →** `/meus-times` (aba Atividade): timeline de
  notificações com abas Gols/Início/Notícias e agrupador "Hoje";
  `/notas` e o feed da home usam o mesmo padrão de linha (avatar ou
  selo + frase + tempo).

### 7. Hygraph — New entry filled in
- **ID:** `hygraph-entry-filled` · **Captura:** 2026-10-22 ·
  **URL:** https://screenrove.com/hygraph/flows#hygraph-entry-filled
- **O que a imagem mostra:** editor em **três colunas**: nav do app à
  esquerda (Overview, Schema, Content, Assets, AI Hub, API Playground),
  trilho de campos no meio-esquerda (Title, Slug, Body, Summary,
  Reading time, Published on, Featured — o ativo marcado), formulário
  central com campos rotulados e selos (Required, Unique, Title) e
  toolbar rica no Body, e trilho INFO/COMMENTS à direita (ENTRY
  INFORMATION, STAGES, LOCALIZATIONS, VERSIONS, AGENTS, VARIANTS).
  Topo com botões "Save" e "Save & publish".
- **O que ensina em ESTRUTURA:** editor não é um form de coluna única —
  é navegação de campos + formulário + trilho de metadados, com a ação
  principal fixa no topo.
- **Aplicação no NS →** `/admin`: editor em 3 colunas (trilho de
  campos + form + trilho INFO com status/slug/contagem), top bar com
  Publicar fixo, pré-visualização no layout real da matéria.

### 8. Fibery — Settings preferences
- **ID:** `fibery-settings-preferences` · **Captura:** 2026-10-22 ·
  **URL:** https://screenrove.com/fibery/flows#fibery-settings-preferences
- **O que a imagem mostra:** as configurações **substituem a sidebar do
  app pela própria navegação** (voltar + "Settings"; grupos Personal,
  Workspace, Features, Data, Subscription, API) e o conteúdo fica num
  cartão central com títulos de seção (Regional Format, Appearance) e
  cada ajuste como título + descrição à esquerda e controle à direita
  (select, dias da semana como círculos, cartões de tema).
- **O que ensina em ESTRUTURA:** página de configurações tem nav
  própria e ajustes como linhas título + descrição + controle — não
  painéis empilhados de checkboxes.
- **Aplicação no NS →** `/meus-times`: nav própria (Times/Alertas/
  Atividade) no desktop, abas no mobile; preferências como linhas de
  ajuste com switch à direita.

### 9. monday.com — Board, main table
- **ID:** `monday-product-board` · **Captura:** 2026-10-21 ·
  **URL:** https://screenrove.com/monday/product/monday-product-board
- **O que a imagem mostra:** rail de ícones + sidebar de workspace,
  abas Main table / Kanban, toolbar (New task, Search, Person, Filter,
  Sort, Hide, Group by) e **grupos com borda lateral colorida**
  (To-Do azul, Completed verde), cada grupo com seu próprio cabeçalho
  de tabela e linhas, células de status como chips de cor cheia,
  **linha de resumo por grupo** (barra colorida + pill de datas) e
  botão "+ Add new group" no fim.
- **O que ensina em ESTRUTURA:** agrupar por blocos com identidade
  própria (cor lateral + cabeçalho + resumo) em vez de uma lista única
  ou de seções soltas.
- **Aplicação no NS →** `/ao-vivo` (grupos por competição colapsáveis
  com borda lateral), `/calendario` (agrupamento dentro do dia) e
  `/admin` Gerenciar (tabela com grupos Matérias/Notas).

### 10. Flask — Activity
- **ID:** `flask-product-activity` · **Captura:** 2026-10-24 ·
  **URL:** https://screenrove.com/flask/product/flask-product-activity
- **O que a imagem mostra:** timeline **escura** com **trilho de tempo
  relativo à esquerda** ("3m ago", "10m ago", "13m ago"), cabeçalhos de
  grupo colapsáveis ("Screenrove left 2 Feedback on …") e, abaixo de
  cada grupo, cartões de evento em grade (avatar + tempo + texto +
  seta de expandir); grupos de assets mostram miniaturas.
- **O que ensina em ESTRUTURA:** feed cronológico com trilho de tempo
  e grupos colapsáveis — o tempo é o organizador visual, não o
  cabeçalho da página.
- **Aplicação no NS →** `/notas` (live blog com trilho de tempo e
  agrupadores "Agora"/"Há 1 hora") e o feed único da home e de
  `/noticias` (agrupadores de data + trilho).

### 11. Eventbrite — Draft event preview (mobile)
- **ID:** `eventbrite-preview-mobile` · **Captura:** 2026-10-22 ·
  **URL:** https://screenrove.com/eventbrite/flows#eventbrite-preview-mobile
- **O que a imagem mostra:** a prévia encolhe para uma **coluna de
  largura de telefone**: header compacto (logo + ícones de busca,
  coração, ingresso, pessoa), faixa azul, ações de compartilhar/
  favoritar, título, linhas de meta com ícones (local, data/hora),
  seções "Overview" e "Good to know" com cartão "Highlights" e, no
  rodapé, uma **barra fixa** (preço/data à esquerda + botão "Reserve a
  spot" à direita).
- **O que ensina em ESTRUTURA:** no mobile, a ação principal vive numa
  barra fixa no rodapé, e o conteúdo é uma coluna única de seções
  curtas com metas em linhas de ícone.
- **Aplicação no NS →** Mobile em geral: `StickyActionBar` no match
  center (Acompanhar + Refresh) e na matéria (Compartilhar + Copiar +
  Topo); `BottomTabBar` como navegação fixa.

### Extra (só notas, sem imagem inspecionada)
- **Todoist — Finish your setup** (`todoist-setup-checklist`,
  2026-10-02,
  https://screenrove.com/todoist/flows#todoist-setup-checklist):
  cartão "Finish your setup" fixado no topo da sidebar (0/3 completo)
  + popover de passos. Ensina o checklist de primeiros passos
  (`ChecklistCard` em `/meus-times`).

### 7.3 Direção para implementação (resumo)

Shell de app (rail 64px + sidebar 240px colapsável no desktop; barra
inferior com 5 abas + top bar compacta em 390px; busca como paleta
⌘K). Home começa pelo hub de placares (`LiveHub` com segmentos Ao
vivo/Hoje/Amanhã e linhas expansíveis) e continua num feed único
cronológico com trilho de tempo; sem hero de matéria, sem lista
numerada, sem grade. Ao Vivo vira console com linhas expansíveis e
grupos colapsáveis. Match center vira dashboard com placar colapsável,
timeline de eventos, donut de estatísticas e barra de ação fixa.
Notícias vira feed denso com agrupadores de data e lead dentro do
fluxo. Matéria vira leitura com trilhos (sumário + ticks + ações).
Calendário vira lista vertical de dias com tile de data. Notas viram
live blog com trilho de tempo e pílula de novas notas. Meus times vira
página de configurações com nav própria, checklist e lista com switch.
Admin vira editor em 3 colunas com trilho INFO e Gerenciar como
tabela. Inventário completo de componentes criados/alterados/removidos
na especificação (§11). Motions do brief 3: sidebar colapsável,
checklist, busca, abas.

### 7.4 O que NÃO foi encontrado (e como contornar)

- **Nenhuma barra inferior (tab bar) de app mobile no catálogo.**
  Três buscas ("bottom navigation mobile app" 1286, "mobile app tab
  bar" 1517, "iphone app bottom tabs" 731) só devolveram dashboards
  SaaS; "duolingo mobile app" (74) e "product hunt mobile" (134) não
  trouxeram nenhuma tela de app com tab bar — o catálogo não tem telas
  de apps iOS/Android com navegação inferior capturadas. A
  `BottomTabBar` é uma transposição: o rail de ícones do Plane
  (vertical) virado para a base + a barra de ação fixa do Eventbrite
  mobile + as abas do Eventbrite home. Nenhuma tela de tab bar foi
  inventada como referência.
- **Nenhum produto esportivo no catálogo** (confirmado de novo; ver
  §6.5). Os padrões de placar, minuto, eventos, escalação e
  classificação continuam desenhados a partir do modelo de dados do NS.
- **Nenhuma home de jornal e nenhum app de notícias** — "news feed
  mobile app" (215) devolve painéis de notificação e atividade; o mais
  próximo de feed editorial continua sendo Feedly/Medium (§6).
- **Contorno:** os padrões esportivos vestem os padrões genéricos
  medidos aqui: hub de placares (Plane + Eventbrite), timeline de
  eventos (Flask + Shortcut), lista de dias (Craft), editor (Hygraph),
  configurações (Fibery), grupos (monday.com), barra de ação fixa
  (Eventbrite mobile). Nenhuma referência esportiva foi inventada — e
  nenhuma marca, logo, texto ou cor proprietária das referências foi
  copiada; só layout, ordem e comportamento.

## 8. Rodada 4 — redesign da página do jogo (2026-12-08)

A rodada 3 transformou o site num app de placares, mas `/jogo/:id`
ficou como uma pilha de painéis: Lances à esquerda, Estatísticas à
direita, escalações enterradas lá embaixo numa tira estreita de
~300px, coluna esquerda vazia (~60% da largura) depois dos Lances.
O Anthony mandou o print e apontou o ponto exato: "essas liinhas" —
as divisórias e o trilho da timeline são frágeis e genéricos. Esta
rodada troca a **grade da página**: 4 faixas (herói → Lances +
Estatísticas → Escalações em largura total → Sobre + Rodada), sem
rail — a escalação ganha ~480px por time a 1366px e a coluna vazia
morre. Paleta e tokens NÃO mudam (ver §6.1); o app shell NÃO é
tocado. Especificação completa em
`~/workspace/goals/new-sports-no-ar/files/redesign-jogo-especificacao.md`.

### 8.1 O que foi explorado nesta rodada

- **`search_screens`: 10 buscas** focadas na página do jogo (nº de
  resultados entre parênteses): live match scoreboard (10), sports
  match detail (9), live activity feed timeline (188), statistics
  dashboard comparison (12), event timeline (520), tabs detail view
  (1378), leaderboard table (1380), head to head comparison panel
  (1510), team roster lineup (1192), dark dashboard widgets grid
  (1092), live blog feed (44), scoreboard widget (90). A busca por
  palavra continua ruidosa — "sports match detail" e "team roster
  lineup" devolvem SaaS sem relação. Os achados vieram de "live
  activity feed timeline" (Flask/Shortcut), "event timeline"
  (Checkly), "tabs detail view" (Shortcut/Twenty), "statistics
  dashboard comparison" (CodeSandbox) e "dark dashboard widgets
  grid" (Sentry/Twenty).
- **6 telas inspecionadas em imagem 1x de verdade** (não só notas de
  texto), todas as 6 no `build_recipe`.
- **`build_recipe`** com as 6 telas, com a direção escuro-único/azul/
  sem-verde e a tese da grade de 4 faixas registrada no brief.
  Arquivos: `~/workspace/newsports/screenrove-build-recipe-4.json`
  (retorno completo) e
  `~/workspace/newsports/screenrove-build-recipe-brief-4.md` (texto
  do brief). Motions medidas no brief: abas (`interior-tabs`, 467ms),
  tabela ordenável (`interior-sortable-table`, cascata 18ms/linha),
  lista reordenável (`interior-reorder-list`).
- Direção visual medida no brief 4 (Linear, captura 2026-09-20):
  Inter para display/corpo/UI; mono Fira Code como alternativa
  gratuita ao Berkeley Mono (licenciado) — Fira Code já era o mono
  do NS. Cantos de 8px para controles compactos; estados vazios
  explicam o conceito e dão uma primeira ação clara.

### 8.2 As 6 referências novas — o que cada uma ensina em termos de ESTRUTURA

Os produtos podem ter mudado desde a data de captura. As telas são
referência de layout, ordem e comportamento — não foi copiado marca,
logo, texto ou cor proprietária de ninguém.

### 1. Checkly — Events
- **ID:** `checkly-product-events` · **Captura:** 2026-10-22 ·
  **URL:** https://screenrove.com/checkly/product/checkly-product-events
- **O que a imagem mostra:** "Events" com uma frase explicativa, uma
  faixa de filtros com checkboxes + bolinha colorida (Failures
  vermelho, Recoveries verde, Degradations âmbar, Test Sessions) e,
  abaixo, um **trilho vertical de datas** ("Today" com ícone de
  calendário, depois "Oct 21 2026") com uma linha fina ligando um
  cartão de evento ("AI assistant: … ran successfully", com hora à
  direita) e um estado vazio em small caps ("NO EVENTS FOUND").
- **O que ensina em ESTRUTURA:** timeline organizada por um trilho
  de datas à esquerda + filtro por tipo com bolinha colorida acima
  dela + estado vazio digno, em caixa alta.
- **Aplicação no NS →** Lances (`MatchTimeline`): trilho de 3px,
  faixa de filtros Todos/Gols/Cartões/Substituições/Outros com
  bolinha semântica, estado vazio em small caps.

### 2. Shortcut — Epic detail
- **ID:** `shortcut-product-epic-detail` · **Captura:** 2026-10-21 ·
  **URL:** https://screenrove.com/shortcut/product/shortcut-product-epic-detail
- **O que a imagem mostra:** breadcrumb, título grande, abas com
  contadores (Overview, Docs 0, Dependencies, Stories 8, Comments 0,
  Reports), seções com cabeçalho + botão Expand (Docs, Dependencies,
  Stories com barra de filtros e tabela densa) e um **rail direito**
  com barra de progresso ("13% Completed, 50% In Progress"),
  Details colapsável (rótulo à esquerda, valor à direita) e Stats
  colapsável (rótulo + ícone + valor + %).
- **O que ensina em ESTRUTURA:** página de detalhe = coluna
  principal com seções e tabela densa + rail de contexto e números
  com colapsáveis; contadores nas abas; progresso como barra no rail.
- **Aplicação no NS →** esqueleto do match center: placar-herói +
  seções com contagem no título ("Escalações · 22 titulares") +
  Sobre o jogo como coluna de campos; o rail em si morre na grade
  nova, mas o padrão Details/Stats vira o widget de contexto.

### 3. Twenty — Company record
- **ID:** `twenty-product-company-record` · **Captura:** 2026-10-22 ·
  **URL:** https://screenrove.com/twenty/product/twenty-product-company-record
- **O que a imagem mostra:** duas colunas — à esquerda, **Fields**
  agrupada (General/Business/Contact/System) com rótulo à esquerda e
  valor à direita, valores vazios em cinza claro ("Address",
  "Linkedin" como placeholder); à direita, a aba **Timeline** com
  divisor de mês ("October 2026"), trilho vertical com nós de ícone,
  tempos relativos à direita ("4 minutes ago", "about 1 hour ago")
  e um cartão de diff expansível.
- **O que ensina em ESTRUTURA:** campos e timeline convivem lado a
  lado quando cada um tem sua coluna e seu ritmo — campos como lista
  de definição, eventos como trilho com tempo relativo.
- **Aplicação no NS →** Sobre o jogo como coluna de campos (rótulo/
  valor, vazio em cinza) ao lado de Outros jogos; Lances como
  timeline com tempos relativos e grupos por período.

### 4. CodeSandbox — Plan details comparison table
- **ID:** `codesandbox-plan-details` · **Captura:** 2026-10-21 ·
  **URL:** https://screenrove.com/codesandbox/flows#codesandbox-plan-details
- **O que a imagem mostra:** tabela de comparação **escura, sem
  bordas externas**: coluna de rótulo à esquerda (título em negrito +
  descrição cinza), valores centralizados por coluna, divisores
  hairline por linha, checks em verde (estrutura, não a cor).
- **O que ensina em ESTRUTURA:** comparação lado a lado não precisa
  de cartões — uma tabela sem bordas externas, com rótulo descritivo
  e valores alinhados por coluna, é mais legível que dois painéis
  separados.
- **Aplicação no NS →** Estatísticas como linhas "versus" (valor
  casa · rótulo · valor fora) e Escalações como confronto lado a
  lado em largura total.

### 5. Twenty — My First Dashboard
- **ID:** `twenty-product-dashboard` · **Captura:** 2026-10-22 ·
  **URL:** https://screenrove.com/twenty/product/twenty-product-dashboard
- **O que a imagem mostra:** grade de widgets em 2 colunas com borda
  de 1px e raio 8px; donut "Deals by Company" com total grande no
  centro ("11 Total") e **legenda paginada** ("‹ 1/2 ›" + amostras de
  cor); gráfico de barras com o valor no topo de cada barra; widgets
  com título próprio ("Pipeline Value by Stage", "Revenue Timeline").
- **O que ensina em ESTRUTURA:** donut com total no centro + legenda
  que pagina quando há muitas séries; widgets com título e ritmo
  próprios numa grade equilibrada.
- **Aplicação no NS →** `StatsDonut` 168px com seletor de métrica
  (a "paginação" da legenda vira troca de métrica: Finalizações ·
  Posse · Chutes no gol) e grade de faixas com widgets de ritmos
  diferentes.

### 6. Sentry — Screenrove Research dashboard
- **ID:** `sentry-product-dashboard` · **Captura:** 2026-10-21 ·
  **URL:** https://screenrove.com/sentry/product/sentry-product-dashboard
- **O que a imagem mostra:** barra de filtros no topo ("All Envs",
  "24H", "All Releases", "10 minutes"), grade de widgets 3×2 com
  título próprio e seletor de séries ("+1 more") em cada widget,
  **estados vazios dentro do widget** ("No data to plot. Try
  adjusting the filters.", "No results found for your query") e um
  widget de anel de score ("Performance Score", número grande no
  centro).
- **O que ensina em ESTRUTURA:** widget vazio não some nem deixa
  buraco — ele explica e dá uma ação, mantendo seu lugar na grade;
  o anel de score é um widget como os outros.
- **Aplicação no NS →** `stats`/`lineups` `null` mantêm o lugar na
  grade com o estado "indisponível" + retry; o donut é um widget de
  score entre os outros.

### 8.3 Direção para implementação (resumo)

Grade de 4 faixas (herói 12 → Lances 7 + Estatísticas 5 →
Escalações 12 → Sobre 4 + Rodada 8), sem rail sticky. Placar-herói
com faixa lateral de competição + minuto em pill; timeline com
trilho de 3px, nós sólidos com cor por tipo, nó de gol 16px
preenchido, filtro por tipo e selo "MAIS RECENTE"; estatísticas
como tabela de comparação com donut de 168px e seletor de métrica;
escalações em confronto lado a lado (~480px por time a 1366px);
Sobre como coluna de campos; Compartilhar como terceira ação
(copiar link, com confirmação). Regras duras de responsividade:
`minmax(0, 1fr)` em toda grade de 2 colunas, `min-width: 0` em
toda a cadeia, container query ≥ 640px para as escalações,
segmentos mobile com `top: 97px`, `scroll-margin-top: 156px`, nada
de máscara global de `overflow-x`. Inventário completo de
componentes criados/alterados/removidos na especificação (§13).

### 8.4 O que NÃO foi encontrado (e como contornar)

- **Nenhum produto esportivo no catálogo** (confirmado de novo;
  ver §6.5 e §7.4). As 10 buscas desta rodada com termos esportivos
  ("live match scoreboard" 10, "sports match detail" 9, "team
  roster lineup" 1192) devolveram SaaS genérico ou telas sem
  relação — o termo casa por palavra solta. Placar, minuto, eventos
  e escalação continuam desenhados a partir do modelo de dados NS.
- **O Checkly é tema claro** — sua estrutura (trilho + filtros por
  tipo + estado vazio) foi transposta para o escuro azul NS; suas
  cores não foram copiadas (as bolinhas do filtro usam o acento NS
  e cores semânticas: âmbar para amarelo, vermelho para vermelho).
- **Contorno:** os padrões esportivos vestem os padrões genéricos
  medidos aqui: timeline com trilho e filtros (Checkly + Flask),
  detalhe com rail de contexto (Shortcut + Twenty), tabela de
  comparação (CodeSandbox), grade de widgets com donut (Twenty +
  Sentry). Nenhuma referência esportiva foi inventada — e nenhuma
  marca, logo, texto ou cor proprietária das referências foi copiada;
  só layout, ordem e comportamento.


## 9. Rodada 5 — redesign TOTAL com base no sofascore.com (2026-12-08)

Consolidação da especificação
(`~/workspace/goals/new-sports-no-ar/files/redesign-site-sofascore-especificacao.md`,
§1 pesquisa ScreenRove + §8 estudo do sofascore.com). Esta rodada
não muda a tese das rodadas 3–4 (app de placares, grade de 4 faixas
no jogo, azul sem verde) — ela **veste o app com a estrutura do
Sofascore observada no navegador** (home + detalhe do jogo, tema
claro, sem login, 2026-12-08 16h06–16h09) e com os padrões genéricos
medidos no ScreenRove. Especificação completa no arquivo acima
(§0 tese, §2–§7 por página, §9 temas, §11 gate de dados, §13
responsividade, §14 verificação).

### 9.1 Pesquisa ScreenRove desta rodada (spec §1)

- **12 buscas** (`search_screens`): dense list rows with status and
  numbers (716), live event feed timeline minute by minute (51),
  date strip week navigation schedule (144), standings table league
  ranking (1379), segmented control tabs filter bar (1658),
  dashboard score widgets grid dark (162), calendar week view day
  list schedule (415), scoreboard widget live score (16), grouped
  list by category collapsible sections (28), notification center
  activity feed panel (112), mobile app bottom tab bar navigation
  (1041), match list grouped by league competition (2, irrelevante —
  o agrupamento por liga veio do Superthread e do §8, não da busca).
- **7 telas inspecionadas em imagem 1x de verdade**, 6 no
  `build_recipe` (máximo 6): Plane (`plane-list-populated`,
  2026-10-21), Superthread (`superthread-product-list`,
  2026-10-22), Todoist (`todoist-product-upcoming`, 2026-10-02),
  Airbnb (`airbnb-product-filters`, 2026-09-21), SurveyMonkey
  (`surveymonkey-product-notifications`, 2026-10-22), Wrike
  (`wrike-product-dashboard`, 2026-10-21) — e Notion
  (`notion-product-03-launch-tracker-table`, 2026-09-30),
  inspecionada em imagem 1x e citada fora do recipe.
  Arquivos: `~/workspace/newsports/screenrove-build-recipe-5.json`
  e `~/workspace/newsports/screenrove-build-recipe-brief-5.md`.
  Motions medidas no brief 5: lista reordenável
  (`interior-reorder-list`), modal (`interior-modal`, 200ms),
  sidebar colapsável (`beautifului-sidebar-nav`, 280ms — já usada),
  avatares de presença (`interior-presence-avatars`).
- **O que cada uma ensina (resumo):** Plane — linha densa
  (identificador mono + título em negrito + chips de estado à
  direita + hairline) → `ScoreRow` v2. Superthread — grupos
  colapsáveis com cabeçalho (nome + contagem + chevron) → grupos
  por competição v2 e `ManageTable`. Todoist — navegação por data
  (mês + setas + botão Today + faixa de semana com hoje destacado;
  grupos de dia "data · Hoje/Amanhã · dia da semana"; dia vazio
  aparece como cabeçalho) → `DateNav` + `MonthCalendarPopover`.
  Notion — pílula de status (bolinha + rótulo) em tabela densa →
  pílulas de estado do jogo e de Publicado/Rascunho no admin.
  Airbnb — filtro como modal/sheet (segmented de 3 vias + rodapé
  "Limpar" + primário com contagem) → `FilterSheet` mobile.
  SurveyMonkey — sino abre sheet de 360px à direita com estado
  vazio digno → `NotificationSheet`. Wrike — cartões de número
  grande no topo + widgets com título + contagem → "Hoje em
  números" no rail e em `/meus-times`.
- **O que NÃO foi encontrado (de novo):** nenhum produto esportivo
  no catálogo (`list_products` q="sports" → 0, q="news" → 0;
  ESPN, Sofascore, FotMob, OneFootball, 365Scores, Flashscore, ge,
  UOL Esporte ausentes) e nenhuma tab bar mobile (busca 11, 1041
  resultados, nenhum app com navegação inferior capturado — a
  `BottomTabBar` continua sendo a transposição declarada: rail do
  Plane + barra fixa do Eventbrite mobile). Nenhuma referência
  esportiva foi inventada; nenhuma marca, logo, texto ou cor
  proprietária das referências foi copiada — só layout, ordem e
  comportamento.

### 9.2 Estudo do sofascore.com — mapeamento (spec §8)

Relatório recebido do navegador (home + detalhe do jogo, tema claro
observado, sem login). Padrão por padrão — adotado, adaptado ou fora
por falta de dado:

**Home**
- 3 faixas com central de jogos + direita editorial → adotado
  (adaptado): home NS em 2 colunas (central ~65% com hub + feed,
  direita editorial); sem anúncios e sem a extrema direita.
- Faixa superior fina com carrossel horizontal de destaques (hora
  ou "FT", escudos pequenos, placar) → adotado: `FeaturedStrip`.
- Cabeçalho azul em 2 linhas + 2ª linha com barra de esportes
  (pílula ativa + "Favourites" + "TV schedule") → adotado
  (adaptado): barra de esportes desktop com Futebol + Favoritos +
  Agenda ("TV schedule" vira "Agenda"; menu em maiúsculas não
  adotado — o NS usa rail/sidebar de app).
- Abas de modo All / Favourites / Competitions → adotado:
  Todos / Favoritos / Competições no hub.
- Navegação por data (seta dia anterior, botão central "Today"
  abrindo calendário mensal com o dia circulado e botão TODAY,
  pontos nos dias de favoritos, seta próximo dia) → adotado:
  `DateNav` + `MonthCalendarPopover`.
- Filtros de estado em pílulas Live (64) / Finished / Upcoming →
  adotado: Ao vivo (N) / Encerrados / Próximos, com contagem real.
- Agrupamento por competição (escudo da liga, nome em negrito,
  país em cinza, contador "mostrados/total", seta recolher/
  expandir; ligas menores recolhidas; ordem alfabética por país)
  → adotado (adaptado): grupos v2 com troféu genérico no lugar do
  escudo (sem dado na fonte) e país só quando a fonte trouxer.
- Linha de jogo ~56px (hora/status à esquerda com minuto vermelho
  em negrito ao vivo, "FT" cinza encerrado, "-" futuro; times com
  escudo ~20px; placar em 2 linhas em negrito, ao vivo/vencedor em
  vermelho; estrela de favorito à direita; selo de período em
  alguns jogos; agregado entre parênteses em mata-mata) → adotado:
  `ScoreRow` v2. Agregado fora — a ESPN não traz agregado.
- Clique na linha abre painel lateral deslizante (resumo, autores
  dos gols com minuto, abas Details/Statistics/Lineups/H2H,
  momentum, linha do tempo, link "FULL PAGE VIEW") → adotado
  (adaptado): `MatchSummaryPanel` com abas Resumo/Lances/
  Estatísticas/Escalações — H2H e momentum com gate (§11), a aba
  nem aparece sem dado.
- Coluna direita ("Highlighted transfers", "Rankings FIFA • UEFA",
  "Top performances", "About") → adaptado: "Hoje em números" +
  "Plantão" + "Competições fixadas". Transfers, rankings e top
  performances fora (sem dado). Sem tabela de classificação na
  home (não há fonte).
- Hierarquia e densidade (cabeçalho maior; ligas e times em
  negrito; placar como elemento mais pesado; hora/minuto/país
  menores em cinza; divisórias 1px) → adotado como princípio na
  linha v2 e nos grupos v2.

**Detalhe do jogo**
- Breadcrumb (Futebol › Europa › competição, rodada) → adotado
  (adaptado): Home › competição › jogo; país só com dado.
- Cartão grande de placar (escudos ~40px, placar grande em
  negrito vermelho ao vivo, cronômetro com segundos, gols em
  texto pequeno cinza, metadados, botões FAVOURITE/comparar/
  incorporar) → adotado (adaptado): gols em texto cinza no herói
  + metadados; cronômetro com segundos não adotado (a fonte não
  dá segundos); comparar/incorporar e TV fora.
- Duas colunas (esquerda estreita = Details; direita larga = abas
  do jogo) → adotado como mapeamento: Lances é a "esquerda
  estreita"; abas viram seções por âncora com deep-link `?tab=`
  (Standings/Media/AI Insights fora; H2H com gate).
- "Live match tracker" (mini-campo com pontos) e "Match Momentum"
  → gate (§11): sem coordenadas/série temporal, fora.
- Linha do tempo com separadores de período ("2nd half 2 - 1",
  "HT 2 - 1") → adotado: "2º tempo · 2 - 1" / "Intervalo · 2 - 1".
- "Player of the Match race", enquetes, clima → fora (sem dado).
- "Commentary" (abas All/Key events) → adaptado: a timeline de
  eventos é o "Key events"; sem aba "All" (sem texto de
  comentário) — sem aba morta.
- "Pre-match standings", "Where to watch", "Match info" (árbitro
  com médias) → fora (sem fonte de classificação/TV); Match info
  condicional, só se o summary ESPN trouxer oficiais.
- Lineups (pílulas + filtros, cabeçalho por time com nota média e
  formação "4-3-3", CAMPO com os dois times espelhados — foto
  circular, número, sobrenome, etiqueta de nota, capitão "(c)" —,
  substituições em duas listas, lesões/suspensões, posições
  médias) → adotado (adaptado): `LineupPitch`. Nota média e
  etiqueta de nota só com dado real (hoje sem dado — sem
  etiqueta). Formação derivada de `formationPlace` + posição,
  nunca inventada. Lesões/suspensões e posições médias fora
  (sem dado).
- Statistics (cartões por grupo MATCH OVERVIEW/SHOTS/ATTACK/
  PASSES/DUELS/DEFENDING/GOALKEEPING, linhas número — métrica —
  número com barra dupla; Shotmap e Attack map) → gate (§11):
  cartões por grupo entram se o acesso Sofascore passar; o padrão
  continua donut + barras com dados ESPN. Shotmap/Attack map fora
  nesta rodada (sem coordenadas).
- H2H (confrontos anteriores, "Streaks", "Goal distribution" por
  faixa de 15 min) → gate (§11): sem fonte, fora.

**Estilo visual observado (tema claro)**
- Fundo cinza-azulado claro, cartões brancos arredondados, texto
  quase preto, secundário cinza; azul-royal de destaque; verde
  para gramados/momentum/notas altas; vermelho/laranja para ao
  vivo; amarelo para cartões/notas médias. Sans, pesos bem
  diferenciados. Densidade alta: linhas ~56px, stats ~32px,
  divisórias 1px, padding 12–16px, blocos separados por 16–24px.
- O NS tira daqui a **estrutura clara** (fundo claro-azulado +
  cartões brancos + densidade + divisórias) como base do tema
  claro (§9 da spec) — com a identidade NS (azul `#635BFF`,
  navy `#0A1E33`), não o azul-royal dele. **Não tira:** o verde
  (gramados, momentum, notas) — ZERO verde no NS, nos dois temas;
  o campo esquemático de escalações usa azul, nunca verde. O
  cronômetro com segundos não é adotado. Esqueletos de
  carregamento e carregamento preguiçoso por aba já são o padrão
  do NS e continuam (abas do painel lateral carregam sob demanda).

**Pendências do relatório (não cobertas na visita)**
- Onde fica o seletor de tema no Sofascore — não detalhado (a
  visita estava no claro). Decisão NS, sem adivinhar: seletor na
  top bar + menu "…" + `/meus-times` (§9.2 da spec), por ser o
  lugar visível e fácil no shell NS.
- O tema escuro do Sofascore não foi observado (só o claro).
  Decisão NS: o escuro continua sendo o azul NS atual — não se
  tenta replicar um escuro que não foi visto.

### 9.3 Direção para implementação (resumo)

Hub v2 (abas de modo + `DateNav` + pílulas com contagem + grupos
v2) com `ScoreRow` v2 e `MatchSummaryPanel` no lugar da expansão
inline; `FeaturedStrip` fino no topo; rail só ≥1280px com "Hoje
em números" (Wrike). `/ao-vivo` mostra os jogos do dia com o ao
vivo em primeiro + `FilterSheet` no mobile. `/jogo/:id` mantém a
grade de 4 faixas (§8) e ganha breadcrumb, gols em texto cinza no
herói, separadores de período, deep-link `?tab=` e `LineupPitch`
(campo espelhado com fotos ESPN + fallback de iniciais, formação
derivada). Shell com 2ª linha de esportes no desktop, `ThemeSelector`
na top bar/menu/configurações e sino abrindo `NotificationSheet`.
Temas claro/escuro/sistema desde o início (§9 da spec), com o claro
desenhado a partir da estrutura clara do Sofascore (§9.2) e o escuro
inalterado. Gate de dados (§11 da spec): momentum, shotmap/attack
map, notas de jogador, H2H, statistics por grupos e lineups com
formação da fonte ficam fora nesta rodada — só ESPN + "indisponível",
sem inventar nada.

**Adendo 2026-12-08 — gate ABERTO (client-side):** o Anthony testou
o fetch do Sofascore no console do navegador a partir do domínio do
New Sports e voltou STATUS+OK com JSON real (evento 16939023) — o
IP residencial passa no challenge e o CORS permite. O detalhe passa
a ser enriquecido por fetch direto do navegador
(`src/lib/sofascore.ts` + `useSofascoreEnrichment`): statistics por
grupos, lineups com formação da fonte e fotos Sofascore (cadeia
ESPN → Sofascore → iniciais), incidents (cartões/subs em tempo
real) e H2H tentado — cada endpoint com fallback próprio (ESPN ou
"indisponível"). Momentum e shotmap/attack map continuam fora: sem
endpoint confirmado na investigação.

## 10. Rodada de correções + home limpa (2026-12-08)

Verificação visual (17h18–17h20, 1920px) do commit `161a7a03` achou
falhas; o Anthony pediu o redesign da home de novo ("CHEIA DE COISA
E MUITO BAGUNÇADA") antes do veredito. Commit `bb732eab` (36
alterados/adicionados, 2 deletados), testes 375/375, lint limpo,
build OK, produção verificada por curl (bundle `index-DxFJl_Xl.js`,
7 rotas 200, SW v4).

- **Gol fantasma (item 1, grave):** registro transitório da ESPN
  gravado em `match_events` e nunca reconciliado — a ESPN chegou a
  3-3 ao vivo e se corrigiu; o Sofascore nunca teve gol do Diarra
  (só `varDecision` 90'+6 `goalAwarded`, sem gol). Correção:
  `reconcileGoalsWithScore`, `parseEspnClock` (prefere o
  `displayValue`), `parseEspnSubstitutions` (9 subs dos rosters),
  `dedupeIncidents` com `playerIn`, placar por período dos gols
  reais ("1º TEMPO · 2 x 1"), herói com sobrenomes. Produção: 14
  lances (5 gols + 9 subs), fantasma ausente. Limpeza histórica
  (`espn-detail-5-5400` + notificação `GOAL 3 x 3`) pendente de
  decisão — o código já neutraliza na leitura.
- **Enriquecimento Sofascore (item 5):** bug real no mapeamento —
  `teamMatches` exigia igualdade exata e a API traz `shortName:
  "FEY"` contra "Feyenoord" do Sofascore → `null` sempre (0 grupos,
  0 H2H, 0 fotos). Corrigido com `teamNamesCompatible` (prefixo com
  fronteira de palavra) + `mergeIncidents` ±1' só entre fontes +
  log diagnóstico `[sofascore]` no console. H2H: ausência correta
  (`/h2h/events` 404 via crawler; path certo desconhecido).
  `scheduled-events` 404 no crawler — se falhar no navegador real,
  jogos encerrados não mapeiam (só ao vivo, via `events/live`).
- **Fotos (item 6):** falta real na ESPN, não bug — Viking 23/23
  dão 404, Feyenoord 22/23 dão 200 (só Nacho Ferri 404). Fotos
  Sofascore entram como 2ª tentativa da cadeia (ESPN → Sofascore →
  iniciais); bytes não verificáveis da VM (403).
- **Home limpa (item 0):** removidos `FeaturedStrip`, `WeekList`/
  "Sua semana", "Hoje em números" da home e "A rodada segue" — todos
  duplicavam informação do hub/DateNav/pílulas. Home: saudação →
  hub → círculos → feed; rail só Plantão + Fixadas. Bundle de
  produção com 0 ocorrências de `featured-strip`.
- **Agrupamento por liga (item 2):** todos os modos renderizam
  `MatchGroup` com "mostrados/total".
- **Contagens (item 4):** "100 jogos" era teto REAL da ESPN (sem
  `limit`, máx. 100 eventos) — corrigido com `limit=500` (05/12 =
  173, 06/12 = 112, 08/12 = 57). 57 vs 49 era duplicação por
  colisão de ids (ESPN vs Sofascore) — `src/lib/counts.ts` com
  `mergeMatches()` por identidade. Pílulas mostram "—" sem dado;
  "Ao vivo agora" igual em todas as páginas.
- **Layout (item 7):** faixa vazia de ~250px (layouts à esquerda
  ≥1600px); logo do /entrar (`BrandLogo.tsx` — navy no claro);
  "Dezembro De 2026" (`formatMonthYear()`); encerrado/agendado diz
  "sem atualização automática" e o polling de 15s só roda ao vivo.
  Rodada "—"/Local "Não informado" mantidos (falta de dado real).
- **Mobile 390px (item 8):** NÃO verificado — Chromium da VM
  bloqueado pela política Hatch WebGL (CDP e chrome-headless-shell
  tentados). Revisão de CSS feita; teste fica no celular do Anthony.
- **Pendente:** verificação visual no navegador (1366px + 390px) —
  home limpa, grupos por liga, cartões de stats, fotos do Viking,
  herói sem corte, logo no claro, logs `[sofascore]` no console;
  limpeza histórica; path do H2H; teste no celular do Anthony.

## 11. Rodada 2 de correções do redesign Sofascore (2026-12-08)

Segunda rodada de correções do redesign Sofascore (commit `bb732eab` →
novo commit da rodada 2, ver GOAL.md). Testes 406/406 (eram 375; +31
novos), lint limpo, build OK, produção verificada por curl (bundle
novo, 7+ rotas 200, SW v4). Esta rodada finalmente inclui a §10
acima, escrita na rodada 1 mas só pushada agora.

- **Item 1 — nomes de liga reais (o "Futebol" morreu):** o scoreboard
  ESPN não traz o nome da liga na lista — o array `leagues` do topo é
  `[{ calendar: [] }]` (inútil) e `competitions[0].league` não existe
  por evento; só o `uid` traz o id (`s:600~l:775~e:401915290` → liga
  775) e, em 11/13 ligas do dia, os links trazem o slug
  (`.../league/uefa.champions`). O nome real vive em duas fontes
  verificadas: a core API ESPN por slug
  (`sports.core.api.espn.com/v2/sports/soccer/leagues/<slug>` →
  `{ id, name }`; verificado: `uefa.champions` → 775 / "UEFA
  Champions League", `col.1` → 650 / "Colombian Primera A", `per.1`
  → 670 / "Peruvian Liga 1") e o summary (`header.league.name`,
  verificado para a liga 650). `resolveLeagueNames()` em
  `server/provider.ts`: 1 fetch por liga DESCONHECIDA (nunca por
  jogo), cache de 24 h em memória, fallback summary quando não há
  slug; se tudo falhar, o nome vira `Liga <id>` — o identificador
  real, nunca um nome inventado — e os grupos continuam separados
  por liga, nunca colapsam num "Futebol" só. Fixture real em
  `server/fixtures/espn-scoreboard-20261208.json`. Produção local:
  `/api/calendar?date=2026-12-08` com 57 jogos e 13 ligas distintas
  com nomes reais, zero "Futebol".
- **Item 2 — agrupamento por liga em "Todos":** `groupByTournament()` /
  `tournamentKey()` em `src/lib/match.ts` — a chave do grupo é o id
  da liga, nunca só o nome (dois nomes iguais não colapsam). Todos os
  modos do hub renderizam `MatchGroup` com "mostrados/total".
- **Item 3 — mapeamento de jogos ENCERRADOS:** o path antigo
  `/sport/football/scheduled-events/<data>` é 404 — todo jogo
  encerrado caía em `null` (só o ao vivo mapeava, via `events/live`).
  Path novo: `scheduled-tournaments` → resolve o id do torneio
  único (`resolveUniqueTournamentId`, por nome normalizado) →
  `/unique-tournament/<id>/scheduled-events/<data>`. Verificado: o
  `scheduled-events` do UCL (id 7) traz o Viking x Feyenoord
  encerrado (id 16939023, 3-2) como primeiro evento. Com o
  mapeamento, o enriquecimento anexa o `sofaId` aos titulares do
  Viking e a cadeia de fotos ESPN → Sofascore → iniciais passa a
  valer também para encerrados.
- **Cartões de stats ESPN por grupo:** sem Sofascore, o
  detalhe mostrava só donut + barras com os 9 campos planos do
  summary. `espnStatsToGroups()` em `src/lib/sofascore.ts` agrupa os
  9 campos reais em 5 categorias (Finalizações, Posse, Passes,
  Duelos, Defesa/Goleiro conforme o dado) — "Grandes chances"/xG
  ausentes nem aparecem (nunca viram 0). `MatchDetailView` usa
  `sofa.groups` quando há Sofascore, senão os grupos ESPN.
- **Item 4 — rótulo honesto do "Ao vivo":** `TodayNumbers` rotulava
  a contagem dos times seguidos como "Ao vivo agora" (lia-se como
  contagem global). Agora: "Ao vivo dos seus times".
- **Item 5 (calendário) — pílulas sem 0 mentiroso:** `CalendarView`
  mostra "—" no carregamento (`countsUnknown` + `pillCount`, com
  "Carregando…") em vez de 0 literal; os blocos vazios gigantes de
  180px no carregamento foram removidos.
- **Item 6 — título do mês:** o calendário tem título com
  `formatMonthYear()` ("Dezembro de 2026", `.calendar-month-title`).
- **Item 7 — Plantão sem duplicar o feed:** `selectPlantaoNotes()` em
  `src/lib/home.ts` deduplica as notas do Plantão contra o feed; a
  home renderiza `plantaoNotes.slice(0, 3)`.
- **Atenção ao deploy:** o resolvedor de ligas faz 1 fetch por liga
  desconhecida na core API ESPN no primeiro `calendar()`/`live()` do
  dia; se a core API estiver bloqueada no egress da Vercel, o
  fallback é o summary — conferir no deploy se os nomes chegam em
  produção como chegaram no local; se vier "Liga <id>", é pendência
  (não inventar nome).
- **Pendente:** verificação visual no navegador (1366px + 390px) —
  grupos por liga com nomes reais, cartões de stats ESPN, fotos do
  Viking em jogo encerrado, pílulas do calendário, título do mês,
  Plantão deduplicado, logs `[sofascore]` no console; limpeza
  histórica (match_events + notificação `GOAL 3 x 3`); path do H2H;
  teste no celular do Anthony; teste 12 (push real) continua
  parcial — pré-existente.

## 12. Rodada 3 de correções do redesign Sofascore (2026-12-08)

Terceira e última rodada do ciclo (commit `8667b484` → `76223324`,
13 entradas, 0 deletados). Testes 437/437 (eram 406; +31 novos),
lint limpo, build OK (bundle `index-Cmr4MQpP.js`), produção
verificada por curl (8 rotas 200, incidents 14, calendário 57/13
ligas, SW v4).

- **Item 3 — uma só atribuição por jogo (ESPN vence os gols):**
  as duas verificações tinham visto artilheiros diferentes para o
  mesmo Viking 3x2 — rodada 1 (ESPN): Askildsen 13', Christiansen
  19', Read 25', Stensness 77', Valente 87'; rodada 2 (página com
  enriquecimento): Christiansen 13'/25', Heggheim 19', Slory 77',
  Christiansen 87'. Com dado fresco (2026-12-08 ~21:00 UTC) o
  Sofascore (`/event/16939023/incidents`) traz EXATAMENTE os 5
  gols ESPN, com assistências (Bjørdal 19', Schaken 25', Tripić
  77') — Heggheim e Slory não aparecem em nenhum ponto do
  payload. Stats finais também concordam (posse 42,3/57,7 ESPN x
  42/58 Sofascore, chutes 22x21, escanteios 4x5, faltas 15x14,
  passes 395x538). Terceira fonte unânime: Flashscore, USA Today,
  PitchLab, Sportradar, Kooora, mygoal90. O Flashscore ainda
  confirma o lance do Diarra aos 90'+6 como gol anulado pelo VAR
  (handball) — coerente com não haver gol dele. A causa exata da
  lista da rodada 2 não foi determinada (não se reproduz em
  nenhuma fonte hoje — hipótese: estado transitório do feed ao
  vivo ou leitura errada na verificação). O fix torna a página
  imune: `mergeIncidents(espn, sofa, finalScore?)` reescrito —
  gols casam por minuto (±1') + lado, e o NOME do jogador não
  entra mais no critério (era isso que duplicava: nomes
  diferentes = 10 gols num 3x2); desempate em duas passadas
  (placar corrido, depois minuto livre mais próximo) preserva
  dois gols reais no mesmo minuto e não duplica quando a lista
  ESPN está incompleta; trava do placar final só em jogo
  encerrado (corta só excedente Sofascore, nunca ESPN; ao vivo
  sem trava). Não-gols: união com `playerNamesMatch`
  (normalizado: caixa/acento/espaço + nome do meio contido —
  sem isso o merge devolvia 12 substituições num jogo de 9:
  "Zlatko Tripic" x "Tripić", "Herman Haugen" x "Herman Johan
  Haugen", "Van Persie" x "van Persie"). Novo
  `resolveMatchStats(sofa, espnStats)`: Sofascore só vence
  quando traz o par completo (flat + grupos); senão a ESPN vale
  por inteiro — o código antigo misturava flat Sofascore +
  grupos ESPN. Fixtures novos com o dado real:
  `sofascore-incidents-16939023.json`,
  `sofascore-statistics-16939023.json`,
  `espn-incidents-401915290-final.json`,
  `espn-statistics-401915290-final.json`.
- **Item 1 — fotos do Viking (diagnóstico com prova):** o
  mapeamento resolve (scheduled-tournaments → UCL id 7 →
  unique-tournament/7/scheduled-events → 16939023) e o Sofascore
  TEM as fotos — Østbø (35769), Askildsen (954855), Daland
  (958915) testados com `GET /api/v1/player/{id}/image` → 200
  binário. A prova de que o caminho não entrega no navegador de
  verificação: Nacho Ferri (1196903) TAMBÉM tem foto no
  Sofascore, mas aparece com iniciais — e o headshot ESPN dele é
  404. Causa restante (não verificável da VM): o fetch ao
  Sofascore falha no navegador de verificação (IP de datacenter
  desafiado pelo Cloudflare, igual aos 403 da VM/Vercel — o teste
  que passou foi no navegador do Anthony, IP residencial) ou o
  `<img>` falha. Correção aplicada: `sofaPlayerImageUrl` agora
  usa `img.sofascore.com` (o host que as próprias páginas de
  jogador do Sofascore embutem) em vez de `www.sofascore.com`.
  Achado secundário corrigido: `parseSofaLineups` ignora
  entradas `type: 'missing'` (Roseth #4 e Bjørshol #18, do
  Viking, eram contados como titulares — 11 + 2 = 13 — e o campo
  nem montava quando só havia o lineups Sofascore). O merge casa
  11/11 titulares com os dados reais. Limitação registrada, sem
  correção deliberada: ESPN grafa "Targhaline" (um L), Sofascore
  "Targhalline" (dois L) — casamento difuso arriscaria atribuir
  foto errada; as fotos do Feyenoord vêm da ESPN mesmo.
- **Item 2 — rosca removida do detalhe:** os cartões por grupo
  são a apresentação única das estatísticas na página do jogo; o
  `StatsDonut` continua no `MatchSummaryPanel` (aba Estatísticas
  do painel lateral) — componente preservado, só o uso duplicado
  saiu.
- **Item 4 — "Ver mais" por liga: não é bug.** O mecanismo já
  existe (`MatchGroup` com `pageSize={10}` + "Ver mais (N
  jogos)" + "Ver menos", em home, /ao-vivo e calendário) e foi
  provado por testes novos (`server/match-group.test.ts`). Em
  08/12 nenhuma liga tinha mais de 10 jogos, por isso o botão
  não aparecia — correto, não havia jogo oculto. Nenhum botão
  morto foi adicionado. Observação registrada: no `LiveHub` o
  `total` do contador vem de `merged` sem filtro de modo/estado,
  enquanto `matches` é a lista filtrada — com filtro ativo o
  contador pode ler "3/12" sem paginação (contagem honesta da
  liga no dia, não jogo oculto).
- **Achado do coordenador na verificação final — `passAccuracy`
  do Sofascore era contagem, não %:** `parseSofaStatistics`
  jogava "Accurate passes" (327/473 no jogo final) direto em
  `flat.passAccuracy`, e `MatchStatsGroups` formata "Accurate
  passes" com `%` — o cartão mostraria "327%"/"473%" sempre que
  o enriquecimento resolvesse. Corrigido: a precisão agora é
  derivada (100 * accurate/total → 83/88 no fixture final); sem
  denominador, o flat fica null e a ESPN vale por inteiro. O
  teste antigo codificava o bug ([83, 91]) e foi atualizado, com
  2 testes novos (fixture final + sem denominador). A ESPN não
  tem o problema (a precisão dela já vem em %).
- **Pendente:** verificação visual no navegador (1366px + 390px)
  — fotos do Viking NO NAVEGADOR DO ANTHONY (os logs
  `[sofascore]` do console e a aba Network dizem se o fetch ou
  o `<img>` falha; o navegador de verificação não consegue
  resolver isso, pois o IP dele é desafiado como o da VM),
  cartões sem a rosca, atribuição única; path do H2H segue
  desconhecido (ausência correta); teste no celular do Anthony
  (mobile 390px); teste 12 (push real) continua parcial —
  pré-existente.
