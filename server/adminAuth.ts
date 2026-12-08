// New Sports — autenticação do painel admin (Bearer ADMIN_TOKEN).
import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Comparação de token de admin (false quando mal configurado). */
export function isAdminToken(token: string): boolean {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || expected.length < 24) return false;
  return safeEqual(token, expected);
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || expected.length < 24) {
    res.status(500).json({
      error: 'Painel administrativo mal configurado: ADMIN_TOKEN com pelo menos 24 caracteres.',
    });
    return;
  }
  const header = req.header('authorization') || '';
  const bearer = header.match(/^Bearer\s+(.+)$/i)?.[1] || '';
  const supplied = req.header('x-admin-token') || bearer;
  if (!supplied || !isAdminToken(supplied)) {
    res.setHeader('WWW-Authenticate', 'Bearer realm="New Sports Admin"');
    res.status(401).json({ error: 'Autenticação administrativa necessária.' });
    return;
  }
  next();
}

/** Mesmo padrão para o cron da Vercel (Bearer CRON_SECRET). */
export function requireCronSecret(req: Request, res: Response): boolean {
  const expected = process.env.CRON_SECRET || '';
  if (expected.length < 24) {
    res.status(500).json({ error: 'Cron mal configurado: CRON_SECRET com pelo menos 24 caracteres.' });
    return false;
  }
  const supplied = req.header('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1] || '';
  if (!supplied || !safeEqual(supplied, expected)) {
    res.status(401).json({ error: 'Autenticação do cron inválida.' });
    return false;
  }
  return true;
}
