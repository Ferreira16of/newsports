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
