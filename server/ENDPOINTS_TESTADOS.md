# Endpoints testados — New Sports (backend)

Testes feitos com `curl` a partir desta VM em **2026-12-08 ~11:18 (-03)**,
com headers completos de navegador (Chrome 124 UA + Origin/Referer
`https://www.sofascore.com` + `Accept-Language: pt-BR`).

## Sofascore

| Endpoint | Base | HTTP | Observação |
|---|---|---|---|
| `GET /sport/football/events/live` | `www.sofascore.com` | **403** | `{"error":{"code":403,"reason":"challenge"}}` (Cloudflare) |
| `GET /sport/football/events/live` | `api.sofascore.com` | **403** | idem |
| `GET /sport/football/events/live` | `api.sofascore.app` | **200, corpo vazio** | `Content-Length: 0`, servidor Varnish, `Retry-After: 0` |
| `GET /event/{id}` | `www` / `api.sofascore.com` | **403** | idem (id de teste 12555600) |
| `GET /event/{id}` | `api.sofascore.app` | **200, corpo vazio** | idem |
| `GET /event/{id}/incidents` | `www` / `api.sofascore.com` | **403** (algumas tentativas `000` = conexão falhou/timeout) | idem |
| `GET /event/{id}/incidents` | `api.sofascore.app` | **200, corpo vazio** | idem |
| `GET /event/{id}/statistics` | `www` / `api.sofascore.com` | **403** | idem |
| `GET /event/{id}/statistics` | `api.sofascore.app` | **200, corpo vazio** | idem |
| `GET /event/{id}/lineups` | `www` / `api.sofascore.com` | **403** | idem |
| `GET /event/{id}/lineups` | `api.sofascore.app` | **200, corpo vazio** | idem |
| `GET /sport/football/scheduled-events/{date}` | — | **404 (confirmado antes)** | nunca usar |

**Conclusão:** desta VM o Sofascore está bloqueado nas 3 bases (403 challenge
ou 200 vazio). O provider tenta as 3 bases em ordem e cai para o ESPN.
`/event/{id}/statistics` e `/event/{id}/lineups` **não puderam ser validados
com dados reais** — o parse é defensivo e as rotas retornam `null` quando não
há dado real (nunca números/escalações inventados). Re-testar de outro IP
rede antes de confiar nesses dois endpoints.

## ESPN (fallback + calendário)

| Endpoint | HTTP | Eventos |
|---|---|---|
| `GET /apis/site/v2/sports/soccer/all/scoreboard` | **200** (664.520 bytes) | **57 eventos** (3 ao vivo no momento do teste) |
| `GET /apis/site/v2/sports/soccer/all/scoreboard?dates=20261208` | **200** | **57 eventos** |
| `GET /apis/site/v2/sports/soccer/all/summary?event=401915290` | **200** (216.917 bytes) | `header` + `boxscore` + `commentary` presentes |

O `summary` da ESPN é usado por `GET /api/match/espn-<id>`.

## Decisões derivadas

- `live()`: Sofascore → se vazio/falhar, ESPN `all/scoreboard` filtrado para
  partidas ao vivo.
- `calendar(date)`: ESPN `?dates=AAAAMMDD` (todas as competições, nada hardcoded).
- `incidents(espn-*)`: retorna `[]`; os lances-chave do scoreboard já vêm
  embutidos no `Match.incidents` do `match(espn-*)`.
- `statistics` / `lineups`: só Sofascore, parse defensivo, `null` sem dado real.
