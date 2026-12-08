# New Sports

Portal esportivo: notícias, notas rápidas, placares de futebol ao vivo, calendário de jogos e notificações. O jogo acontece aqui.

**Stack:** Vite + React 19 + TypeScript + Tailwind 4 · Express (funções serverless Node na Vercel) · Supabase (Postgres) · Web Push (VAPID) · Agendador no banco (pg_cron, 1/min).

**Design:** tipografia editorial — Red Hat Display (manchetes) + Source Serif 4 (corpo de matéria), via Fontsource (bundle local). Referências de layout no ScreenRove em `src/DESIGN_REFERENCES.md` e `screenrove-build-recipe.json`; identidade NS (navy #0A1E33, neon #6EFF3F, quase-preto #050505).

## Estrutura

```
src/                  Frontend React (SPA, router por pushState)
  views/              Home, Notícias, Artigo, Notas, Ao vivo, Calendário, Jogo, Admin, Meus Times
  lib/                api.ts, format.ts, push.ts
  components/         ui.tsx (MatchCard, ArticleCard, TeamLogo)
server/               Backend compartilhado (dev local + Vercel)
  provider.ts         SportsDataProvider / SofascoreProvider / EspnProvider
  store.ts            Persistência no Supabase
  polling.ts          PollingEngine: detecção de gol, dedup, priming, status
  push.ts             Web Push (VAPID) + fan-out
  app.ts              Rotas Express (/api/*)
  *.test.ts           Testes unitários (node:test)
api/[...path].ts      Wrapper Vercel do app Express
server.ts             Dev server (porta 3001) + dist/ estático em produção
supabase/migrations/  Schema (001_init.sql) — já aplicado no projeto
public/               Logos NS, sw.js, manifest, robots.txt, og-image.png
```

## Rodar local

```bash
cp .env.example .env   # preencha com os valores reais (nunca commite o .env)
npm install
npm run dev            # frontend em :3000 + API em :3001 (proxy /api)
# ou produção local:
npm run build && npm start
```

Scripts: `dev`, `build`, `start`, `lint` (`tsc --noEmit`), `test` (`node --import tsx --test server/*.test.ts`).

## Variáveis de ambiente

| Variável | Onde | Uso |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | servidor (+ `VITE_*` no frontend) | Projeto Supabase `newsports` (ref `jhompnxjowohjtmveixn`, sa-east-1) |
| `DATABASE_URL`, `SUPABASE_DB_PASSWORD` | servidor | Acesso direto ao Postgres (migrations manuais) |
| `ADMIN_TOKEN` | servidor | Bearer para `POST/DELETE /api/articles` e `/api/notes` (mín. 24 chars) |
| `CRON_SECRET` | servidor | Bearer para `GET /api/cron` (mín. 24 chars) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | servidor | Web Push (gerar com `npx web-push generate-vapid-keys`) |
| `PORT`, `POLL_INTERVAL_MS` | dev local | Padrão 3001 / 60000 |

## Deploy na Vercel

O projeto Vercel **já existe** (importado de `Ferreira16of/newsports`, branch `main`). Para reconfigurar:

1. `vercel.json` já define build (`npm run build`), `outputDirectory: dist` e rewrites da SPA. O polling é feito pelo próprio banco: um job `pg_cron` no Supabase (`newsports-poll-1min`) chama `GET /api/cron` a cada minuto — o plano Hobby da Vercel só permite cron 1x/dia, então o cron **não** vai no `vercel.json` (se for, o deploy é recusado com erro).
2. Em **Settings → Environment Variables**, configure todas as variáveis da tabela acima (valores do `.env` local; o `ADMIN_TOKEN` e o `CRON_SECRET` atuais estão lá).
3. Deploy da `main`. Confira `/api/health` e os logs do cron.

## Arquitetura

```
Navegador ──15s──> /api (Vercel) ──cache──> Supabase (matches, articles, notes)
                     │  cron 1/min
                     └─> Sofascore (ao vivo) ──fallback──> ESPN (ao vivo + calendário)
```

- **Polling backend → fonte: 1 vez por minuto** via `/api/cron` (job `pg_cron` no Supabase, 1/min; o Vercel Cron do plano Hobby só permite 1x/dia). O frontend atualiza a cada 15 s a partir da **nossa** API/cache, nunca direto na Sofascore.
- **Dedup:** placar anterior x atual detecta gol; cada incidente tem `external_event_id` único por partida (`match_events`, unique) — só o novo gera notificação. Na primeira leitura de uma partida os incidentes são registrados sem notificar (priming persistido no banco, não em memória).
- **Status:** notstarted, 1st_half, halftime, 2nd_half, extratime, penalties, finished, canceled, postponed. Partidas finalizadas saem do ao vivo e param o polling intensivo.
- **Notificações:** publicar matéria cria `NEW_ARTICLE` (dedupe por slug); gol/cartão/início/intervalo/fim criam notificações com `dedupe_key`. Web Push via service worker (`public/sw.js`) + fan-out por prefs e times/partidas seguidos. Sem service worker ativo, as notificações aparecem in-app (`/api/notifications`).
- **Camada de dados:** `SportsDataProvider` abstrai a fonte (`SofascoreProvider`, `EspnProvider`). IDs Sofascore ficam nus (`12345678`); ESPN usa prefixo `espn-<id>`.

## Fontes de dados — fatos medidos em 2026-12-08

- Sofascore `GET /sport/football/events/live`, `/event/{id}`, `/event/{id}/incidents`: **HTTP 403** desta VM nas bases `www` e `api.sofascore.com` (`{"error":{"code":403,"reason":"challenge"}}`); `api.sofascore.app` responde **200 com corpo vazio**. O código usa headers completos de navegador + rotação das 3 bases e cai para o ESPN. Se a Sofascore voltar a responder (ex: da Vercel), ela volta a ser a fonte primária sem mudar código.
- ESPN `site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard`: **200, 57 eventos (3 ao vivo)** em 2026-12-08; `?dates=AAAAMMDD` também 200 — é o fallback ao vivo e a fonte do calendário (todas as competições, nada hardcoded). O nome da liga não vem no scoreboard (`leagues: [{"calendar":[]}]`); o nome real chega no detalhe via summary (`header.league.name`).
- `GET /sport/football/scheduled-events/{date}`: **404 confirmado** — não é usado.
- Detalhes em `server/ENDPOINTS_TESTADOS.md`.

## Desvios do pedido original (com motivo)

1. **Polling de 10 s → 1 min (backend) + 15 s (frontend):** o plano Hobby da Vercel só permite cron 1x/dia, então o polling usa um job `pg_cron` no Supabase que chama `GET /api/cron` a cada minuto. O placar na tela continua rápido porque o frontend consulta nosso cache a cada 15 s.
2. **Calendário via ESPN, não Sofascore:** o endpoint de agenda da Sofascore é 404; o ESPN scoreboard por data cobre todas as competições sem hardcode.
3. **Estatísticas e escalações retornam `null` hoje:** impossível validar com dados reais desta VM (Sofascore 403/corpo vazio). O código antigo tinha estatísticas e escalações padrão **inventadas** — deliberadamente não reaproveitadas. O parse é defensivo e as abas mostram "indisponível" quando não há dado real.
4. **Minutos nunca inventados:** o código antigo retornava `"38'"`/`"71'"` como padrão; agora o minuto só vem do dado bruto.
5. **Nome da competição "Futebol" no calendário/live:** o scoreboard do ESPN não traz o nome da liga; o nome real aparece no detalhe da partida (via summary).
6. **Sem importação automática de notícias:** o código antigo importava manchetes da ESPN e **inventava o corpo** da matéria. O New Sports não inventa conteúdo editorial: matérias e notas vêm só da publicação do admin (`/admin`, com `ADMIN_TOKEN`).
7. **Priming persistido no banco:** o `Set` em memória do código antigo perderia o priming entre invocações serverless e renotificaria incidentes antigos. A primeira visão da partida no banco registra sem notificar.
8. **Detecção de fim de jogo por desaparecimento:** o `live()` só retorna partidas em andamento, então uma partida encerrada some sem evento de status. O polling confere partidas ao vivo que sumiram do live via `provider.match()` antes de gerar `MATCH_END`.
9. **Login do admin valida o token via `GET /api/articles`:** não há endpoint de check-auth; 401/403 = token inválido.
10. **Validação de imagem aceita caminho local:** `coverImage` aceita `/...` (asset em `public/`), além de `https://` e `data:image/`.
11. **Logo principal é o NS branco:** `public/logo-ns-white.png` (transparente, 1245x897) no header/footer/admin; `og-image.png` (1200x630, fundo navy) gerada a partir dele; favicon continua `logo.png`.

## Testes obrigatórios (resultado em 2026-12-08)

| # | Teste | Resultado |
|---|---|---|
| 1 | Descoberta de jogos ao vivo | ✅ 3 ao vivo via ESPN (Sofascore 403 da VM) |
| 2 | Obtenção do `event.id` | ✅ `espn-401899506` (exemplo verificado) |
| 3 | Consulta da partida | ✅ `GET /api/match/espn-401899506` 200 (Carrarese 0 x 0 Pisa, 26') |
| 4 | Consulta de incidentes | ✅ 200, `[]` (ESPN não fornece incidentes) |
| 5 | Detecção de novo gol | ✅ testes unitários (mandante/visitante/ambos/sem mudança) |
| 6 | Detecção de novo cartão | ✅ testes unitários + código (dedup por id) |
| 7 | Deduplicação | ✅ testes unitários + unique no banco |
| 8 | Atualização do placar | ✅ polling persiste placar em `matches` (3 partidas) |
| 9 | Sistema de calendário | ✅ `GET /api/calendar?date=2026-12-08` 200, 57 eventos |
| 10 | Publicação de matéria | ✅ `POST /api/articles` 201, visível em `/api/articles` e por slug |
| 11 | Notificação de nova matéria | ✅ `NEW_ARTICLE` criada (dedupe por slug), sem duplicar |
| 12 | Notificação de evento esportivo | ⚠️ **parcial:** lógica testada em unidade + polling real rodando; nenhum gol/cartão aconteceu durante a verificação ao vivo (ESPN sem incidentes), então o push de evento real ainda não foi observado ponta a ponta. O fan-out só dispara quando um evento novo surgir. |

Verificação completa: `npm run lint` ✅ · `npm test` **42/42** ✅ · `npm run build` ✅ · servidor local: `/api/health`, `/api/live`, `/api/calendar`, `/api/articles`, home HTML — todos 200, nenhum 500. Admin sem token: 401. Cron com `CRON_SECRET`: 200.
