// New Sports — wrapper Vercel (serverless) para /api/match/:id.
// A função catch-all api/[...path].ts só casa UM segmento sob /api/;
// rotas aninhadas precisam de arquivo explícito com segmento dinâmico.
// Reexporta o app Express, que faz o roteamento pelo caminho original.
import app from '../../server/app.js';

export default app;
