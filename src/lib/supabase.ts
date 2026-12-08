import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Cliente Supabase (Auth) — só a anon key no frontend, nunca a
 * service_role. As vars VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY são
 * configuradas na Vercel pelo worker de config; sem elas o cliente
 * fica indisponível (null) e a UI mostra "login indisponível" em vez
 * de quebrar — o build local não tem essas vars.
 *
 * Fluxo: PKCE (flowType explícito; é o padrão do supabase-js v2).
 * O link de confirmação de e-mail / recuperação de senha chega como
 * `?code=...` em /auth/callback e é trocado por sessão com
 * exchangeCodeForSession. O fluxo implícito antigo (#access_token) é
 * aceito como fallback pelo detectSessionInUrl do próprio cliente.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isAuthAvailable = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isAuthAvailable
  ? createClient(url as string, anonKey as string, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
