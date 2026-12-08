// New Sports — wrapper Vercel (serverless).
// Importa o app Express de server/app.ts e exporta o handler.
// NÃO inicia polling no import: o cron da Vercel chama /api/cron (1 min).
import app from '../server/app.js';

export default app;
