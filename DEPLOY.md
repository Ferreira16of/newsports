# Deploy do New Sports na Vercel

## Configuração

1. Importe `Ferreira16of/newsports` na Vercel, com a branch `main` como produção.
2. O repositório já inclui `vercel.json` para executar `npm run build`, servir os arquivos `dist` e agendar `/api/cron` a cada minuto.
3. Em **Settings → Environment Variables**, configure:
   - `ADMIN_TOKEN`: segredo aleatório com pelo menos 24 caracteres, para rotas editoriais.
   - `CRON_SECRET`: segredo diferente, com pelo menos 24 caracteres, enviado pelo Cron como Bearer.
4. Faça o deploy e confira `/api/health`. A execução cron autenticada pode ser conferida nos logs da Vercel.

A configuração do repositório não cria um projeto na conta Vercel nem preenche variáveis secretas. O vínculo da conta e dos secrets ainda precisa ser feito no painel da Vercel.

## Limitações funcionais no ambiente serverless

- O Vercel Cron roda pelo menos uma vez por minuto, sujeito ao plano. Não substitui polling a cada 10–15 segundos.
- Os dados editoriais, estado de eventos e deduplicação ainda estão em memória no processo; podem se perder entre invocações/instâncias. Use banco compartilhado antes de produção.
- SSE/conexões longas não são confiáveis como entrega contínua em funções serverless. Para alertas persistentes e push com o site fechado, integrar banco, fila e Web Push.
- Para monitoramento de futebol em tempo quase real, mantenha o worker persistente fora da função serverless e use este deployment para o frontend e API.
