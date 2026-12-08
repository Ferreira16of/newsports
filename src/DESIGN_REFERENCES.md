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
