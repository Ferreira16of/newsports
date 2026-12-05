import { timingSafeEqual } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || expected.length < 24) {
    return res.status(503).json({ error: 'Painel administrativo desativado: configure ADMIN_TOKEN com pelo menos 24 caracteres.' });
  }

  const header = req.header('authorization') || '';
  const bearer = header.match(/^Bearer\s+(.+)$/i)?.[1] || '';
  const supplied = req.header('x-admin-token') || bearer;
  if (!supplied || !safeEqual(supplied, expected)) {
    res.setHeader('WWW-Authenticate', 'Bearer realm="New Sports Admin"');
    return res.status(401).json({ error: 'Autenticação administrativa necessária.' });
  }
  next();
}
