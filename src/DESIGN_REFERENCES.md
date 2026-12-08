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

