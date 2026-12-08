// New Sports — validação de access token do Supabase Auth (servidor).
// O token do usuário prova quem ele é; o service_role nunca é usado aqui
// nem vai para o cliente. Usado para vincular a inscrição de push ao
// user_id e para o endpoint de teste de push.
import type { Request } from 'express';

export function bearerToken(req: Request): string | null {
  const header = req.header('authorization') || '';
  return header.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() || null;
}

export function isSupabaseAuthConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
}

/**
 * Valida um access token do Supabase Auth no servidor
 * (GET <SUPABASE_URL>/auth/v1/user com o token + apikey anon).
 * Devolve o user id ou null quando o token é inválido/expirado, o Auth
 * não responde ou as envs do servidor não estão configuradas.
 */
export async function getUserIdFromToken(token: string): Promise<string | null> {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey || !token) return null;
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/auth/v1/user`, {
      headers: { apikey: anonKey, authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { id?: unknown };
    return typeof data.id === 'string' && data.id.length > 0 ? data.id : null;
  } catch {
    return null;
  }
}
