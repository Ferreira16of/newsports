# Investigação — Sofascore como fonte secundária do detalhe (2026-12-08)

Caso de reprodução: `espn-401915290` — Viking FK x Feyenoord, UEFA Champions
League, 2026-12-08 17:45Z (20:45 em Stavanger / 14:45 -03). Ao vivo durante
os testes (~15:04–15:10 -03).

## Veredicto

**NÃO conectar o Sofascore.** O Sofascore continua bloqueado em TODOS os
egresses que o servidor pode usar (VM e Vercel). O mapeamento ESPN →
Sofascore existe e é confiável, e o Sofascore tem dado real e rico — mas o
servidor não consegue buscá-lo. O "indisponível" continua sendo a resposta
correta para a via Sofascore.

**Achado principal (fora do escopo Sofascore, para o coordenador decidir):
o `summary` da ESPN — que o app JÁ busca em `match(espn-*)` — contém
estatísticas reais E escalações reais.** Ver seção 4. É a via que resolve a
reclamação do Anthony sem depender do Sofascore.

## 1. O Sofascore responde? NÃO (VM e Vercel)

Testado 2026-12-08 ~15:05 -03, com os headers exatos de `provider.ts`
(Chrome 124 UA + Origin/Referer sofascore.com + Accept-Language pt-BR),
via curl e via Node `fetch` (undici). Mesmo resultado nas 3 bases:

| Base | `GET /sport/football/events/live` | Outros paths |
|---|---|---|
| `www.sofascore.com` | **403** `{"error":{"code":403,"reason":"challenge"}}` | idem (`/search/all`, `/sport/football/scheduled-events/2026-12-08`) |
| `api.sofascore.com` | **403** `{"error":{"code":403,"reason":"Forbidden"}}` | idem |
| `api.sofascore.app` | **200, corpo vazio** (`Content-Length: 0`, Varnish, `Retry-After: 0`) | idem, 200 vazio em todos os paths |

Headers completos de navegador (incl. `sec-ch-ua`, `sec-fetch-*`,
`Accept-Encoding: gzip`) **não mudam nada** — o bloqueio é por IP/egress
(Cloudflare challenge), não por header. A VM sai por um proxy de egress
(`hatch-egress-proxy:3128`); sem proxy alternativo disponível.

**Produção (Vercel), GETs somente-leitura, ~15:05 -03:**

| Endpoint | Resposta |
|---|---|
| `GET /api/match/16939023` | **404** `{"error":"Partida não encontrada."}` |
| `GET /api/match/16939023/statistics` | `null` (200) |
| `GET /api/match/16939023/lineups` | `null` (200) |
| `GET /api/match/16939023/incidents` | `[]` (200) |

Ou seja: o egress da Vercel também não passa no challenge. `statistics` /
`lineups` já existem para ids numéricos e devolvem `null` — a prova de que
o `fetchSofascore` falha em produção também, sem precisar de deploy novo
para testar.

**Único egress que responde:** o crawler do `browser.open` (outro IP).
Por ele, todos os endpoints acima devolvem JSON real (seções 2 e 3). O
servidor não pode usar esse egress — ele não é um caminho de runtime.

## 2. Mapeamento ESPN → Sofascore: EXISTE e é confiável (mas inutilizável no runtime)

Via `browser.open`, `GET /sport/football/events/live` (crawleado 18:05 UTC)
contém o jogo como **primeiro evento**:

- **Sofascore event id: `16939023`** (slug `feyenoord-viking-fk`)
- `homeTeam`: Viking FK (id `1164`), `awayTeam`: Feyenoord (id `2959`)
- `tournament`: UEFA Champions League (`uniqueTournament.id` 7,
  `tournament.id` 138314), `roundInfo.round` 6
- `startTimestamp`: `1796751900` = **2026-12-08 17:45:00Z** — idêntico ao
  `date: 2026-12-08T17:45Z` do summary ESPN
- `status`: `1st half` (code 6), placar 2–0 no momento do crawl
  (ESPN marcava 1–0 aos 19'; o 2º gol foi aos 19' — Askildsen 13',
  Christiansen 19', confirmados nos incidents)

Validação cruzada: mesmos times + mesma data/hora de início (timestamp
exato) + mesma competição + placar coerente. O caminho de mapeamento é:
lista de eventos Sofascore (live ou `scheduled-events/<data>`) → casa por
nomes normalizados dos dois times + `startTimestamp` + torneio. A busca
`/search/all?q=Viking FK` também funciona, mas é ambígua por nome
(Viking FK, Viking FK II, Viking FK feminino, U19) — **não usar busca por
nome como mapeamento**; o casamento por evento é o confiável.

**Por que não adianta implementar:** o mapeamento só seria resolvido com
uma chamada Sofascore em runtime — que falha em todos os egresses do
servidor. Implementar o código de mapeamento agora seria código morto que
só devolveria `null`. Se um dia o egress desbloquear, o desenho acima
(live/scheduled-events + casamento por times + timestamp + torneio, com
cache curto) é o que deve ser implementado — e então os parsers precisam
dos dois acertos da seção 3.1.

## 3. O que o Sofascore devolve para esse jogo (via crawler, 18:05 UTC)

Tudo real, formato compatível com os parsers atuais — com 2 ressalvas
(§3.1).

- **`/event/16939023/incidents`** — 3 incidentes: gol Askildsen 13'
  (1–0, `incidentType: goal`, `isHome: true`), gol Christiansen 19'
  (2–0, `assist1: Henrik Bjørdal`), marcador de período (`First half`,
  45'). Corrobora o gol ESPN (Askildsen 13').
- **`/event/16939023/statistics`** — `statistics[0]` (period `ALL`) com
  7 grupos (Match overview, Shots, Attack, Passes, Duels, Defending,
  Goalkeeping). Overview: posse 49%/51%, xG 0.63/0.04, big chances 2/0,
  total shots 7/1, shots on target 2/0, corners 2/0, fouls 3/2, passes
  98/107. Há também período `1ST` com os mesmos grupos.
- **`/event/16939023/lineups`** — `confirmed: true`; 11 titulares +
  reservas por time, com `player.{name, position G/D/M/F, jerseyNumber}`,
  `shirtNumber`, `substitute: false/true`. Ex.: Østbø (G #1), Daland
  (D #27), Askildsen (M #7), Christiansen (F #20).

### 3.1 Ressalvas nos parsers atuais (só importam se o Sofascore desbloquear)

- `parseSofascoreStatistics`: o item de passes se chama **`"Passes"`**,
  não `"Total passes"` — o parser atual não o casa (`passes` ficaria
  `[0, 0]`). `"Accurate passes"` vem como `"83"` (sem `%`), então o
  ramo de `passAccuracy` (que exige `%`) também não casa. Posse, chutes,
  chutes no gol, escanteios, faltas e big chances casam normalmente.
  Cartões amarelos/vermelhos não aparecem no overview quando são 0 —
  o parser não distingue "0 cartões" de "sem dado de cartões".
- `parseSofascoreLineups`: `entry.jerseyNumber` é **string** (`"1"`) e
  o número está em `entry.shirtNumber` (number). O parser só aceita
  `jerseyNumber` number → todos os números virariam `0`. Precisa ler
  `shirtNumber` ou converter a string.

## 4. Achado: a ESPN JÁ fornece estatísticas e escalações (via summary)

O `summary` ESPN (`/apis/site/v2/sports/soccer/all/summary?event=<id>`,
HTTP 200, ~414 KB) — que `match(espn-*)` já busca — contém:

- **`boxscore.teams[].statistics`** — 26–28 itens por time no jogo ao
  vivo (Viking 48.6% posse, 6 chutes, 1 no gol, 2 escanteios, 2 faltas,
  0 amarelos, 0 vermelhos, 96 passes, 82 certos, 90% precisão; Feyenoord
  51.4%, 1 chute, 0 no gol, 0 escanteios, 106 passes, 91 certos).
  Campos: `possessionPct`, `totalShots`, `shotsOnTarget`, `wonCorners`,
  `foulsCommitted`, `yellowCards`, `redCards`, `totalPasses`,
  `accuratePasses`, `passPct`, `saves`, `offsides`, etc.
  **Não há "big chances" na ESPN** — `MatchStats.bigChances` ficaria
  sem dado real (manter `[0, 0]` seria inventar; o frontend precisaria
  tratar ausência).
- **`rosters[].roster[]`** — 11 titulares + 12 reservas por time, com
  `starter`, `jersey`, `athlete.fullName`, `position.abbreviation`
  (`G`, `CD-L`, `CD-R`, `LB`, `RB`, `CM`, `LM`, `RM`, `F`, `LF`, `RF`,
  `SUB`), `formationPlace` (1–11). Ex.: Østbø (G #1), Daland (CD-L #27),
  Askildsen (LM #7), Christiansen (RF #20) — **idênticos aos do
  Sofascore**. Não há string de formação ("4-3-3"); só `formationPlace`.

Validação por estado (3 jogos, 2026-12-08):

| Jogo | Estado | Stats | Rosters |
|---|---|---|---|
| `401915290` Viking x Feyenoord | ao vivo (`in`) | 28 itens/time, com `possessionPct` | 23/time (11 titulares) |
| `401882444` Athletic Club x Alavés | encerrado (`post`) | 23 itens/time, posse 72.6/27.4 | 23/21 (11 titulares) |
| `401915289` AEK x Galatasaray | agendado (`pre`, 20:00Z) | **4 itens/time, sem `possessionPct`** — são agregados da temporada (`goalDifference`, `totalGoals`, `goalAssists`, `goalsConceded`), NÃO stats da partida | **0/time** (escalação ainda não anunciada) |

Regra honesta para a via ESPN (se o coordenador autorizar): só servir
stats quando o jogo estiver ao vivo/encerrado **e** `possessionPct`
(ou `totalShots`) estiver presente; só servir lineups quando houver 11
titulares. Fora disso, continua `null` ("indisponível") — jogo agendado
não tem dado real, e não se inventa.

Fixtures (respostas reais, recortadas para `boxscore` + `rosters`):

- `server/fixtures/espn-summary-401915290-live.json` (15 KB, ao vivo)
- `server/fixtures/espn-summary-401882444-finished.json` (14 KB, encerrado)
- `server/fixtures/espn-summary-401915289-scheduled.json` (1,5 KB, agendado)

## 5. O que NÃO foi conectado (e por quê)

Nenhuma mudança em `provider.ts`, `app.ts` ou `polling.ts`. Ligar o
Sofascore como fonte secundária exigiria que o runtime buscasse o
Sofascore — o que falha na VM e na Vercel. Não há gambiarra aceitável:
adivinhar id, casar por nome aproximado sem validação, ou servir dado
gravado de outra hora como se fosse ao vivo estão fora de questão.
Também não foi mexido Supabase, env, `vercel.json`, SW, visual ou paleta.

## 6. Próximo passo sugerido (decisão do coordenador)

Implementar stats + lineups para `espn-*` a partir do summary ESPN
(`parseEspnStatistics` de `boxscore.teams[].statistics` por `name`;
`parseEspnLineups` de `rosters[].roster[]` com `starter`/`jersey`/
`position.abbreviation` mapeado para `G/D/M/A`; remover o early-`null`
de `espn-*` nas rotas `/statistics` e `/lineups` em `app.ts`; testes
com as fixtures acima + fallback `null` quando sem dado real). Atenção:
a ESPN não tem "big chances" — o frontend precisa tratar a ausência sem
inventar o número. Incidentes continuam vindo do `Match.incidents`
(detalhes do scoreboard) — o Sofascore seria a única fonte de cartões
em tempo real, e está bloqueado.
