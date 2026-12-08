// New Sports — dev server (localhost:3001).
// Monta o app (server/app.ts), serve dist/ + fallback SPA quando há build,
// expõe SSE em /api/stream e inicia o polling local.
// Na Vercel (VERCEL=1) o polling NÃO inicia aqui: o cron chama /api/cron.
import express, { type Request, type Response } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { app } from './server/app.js';
import { pollingEngine } from './server/polling.js';

const PORT = Number(process.env.PORT || 3001);
const POLL_INTERVAL_MS = Number(process.env.POLL_INTERVAL_MS || 60_000);

// SSE — alertas em tempo real (gol, cartão, início/fim, matéria, nota).
app.get('/api/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  pollingEngine.addSseClient(res);
  res.write(`event: connected\ndata: ${JSON.stringify({ status: 'connected', time: Date.now() })}\n\n`);
  const ping = setInterval(() => {
    if (!res.writableEnded) res.write(': ping\n\n');
  }, 25_000);
  req.on('close', () => clearInterval(ping));
});

// Frontend buildado (quando existir dist/).
const distPath = path.join(process.cwd(), 'dist');
if (existsSync(distPath)) {
  app.use(express.static(distPath, { maxAge: '1h', index: false }));
  app.get('*', (req: Request, res: Response) => {
    if (req.path.startsWith('/api/')) {
      res.status(404).json({ error: 'Rota não encontrada.' });
      return;
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.info(`[New Sports] API na porta ${PORT}`);
  if (process.env.VERCEL !== '1') {
    pollingEngine.start(POLL_INTERVAL_MS);
  } else {
    console.info('[New Sports] Vercel: polling via /api/cron (1 min).');
  }
});
