import type { SupabaseClient } from '@supabase/supabase-js';
import { errorMessage } from './api';

/** Validação e mensagens da autenticação — funções puras, testadas em auth.test.ts. */

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export interface AuthInputErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
}

/**
 * Valida e-mail + senha do formulário de auth. Senha mínima de 6
 * caracteres (mínimo do Supabase). Quando `confirmPassword` é passado
 * (criar conta), ele precisa ser igual à senha.
 */
export function validateAuthInput(
  email: string,
  password: string,
  confirmPassword?: string,
): AuthInputErrors {
  const errors: AuthInputErrors = {};
  if (!isValidEmail(email)) errors.email = 'Digite um e-mail válido.';
  if (password.length < 6) errors.password = 'A senha precisa ter pelo menos 6 caracteres.';
  if (confirmPassword !== undefined && confirmPassword !== password) {
    errors.confirmPassword = 'As senhas não coincidem.';
  }
  return errors;
}

/**
 * Traduz erros do Supabase Auth para pt-BR legível. Mensagens
 * desconhecidas passam por errorMessage (nunca "[object Object]").
 */
export function translateAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const msg = raw.toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos. Confira os dados e tente novamente.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Você ainda não confirmou seu e-mail. Abra o link enviado para a sua caixa de entrada.';
  }
  if (msg.includes('user already registered') || msg.includes('user already exists')) {
    return 'Já existe uma conta com esse e-mail. Tente entrar.';
  }
  if (msg.includes('password should be at least 6 characters')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (msg.includes('invalid format') || msg.includes('unable to validate email')) {
    return 'Digite um e-mail válido.';
  }
  if (msg.includes('email rate limit exceeded')) {
    return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.';
  }
  if (msg.includes('only request this once every 60 seconds')) {
    return 'Aguarde 60 segundos antes de pedir outro e-mail.';
  }
  if (msg.includes('expired') || msg.includes('token has expired')) {
    return 'O link expirou. Peça um novo e-mail e tente de novo.';
  }
  if (msg.includes('same password')) {
    return 'A nova senha precisa ser diferente da atual.';
  }
  return errorMessage(err, 'Não foi possível completar. Tente novamente.');
}

/** Access token da sessão atual (para chamar endpoints autenticados). */
export async function getAccessToken(client: SupabaseClient | null): Promise<string | null> {
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token ?? null;
}

/** Encerra a sessão do usuário (o login de admin por token não é tocado). */
export async function signOutUser(client: SupabaseClient | null): Promise<void> {
  if (!client) return;
  await client.auth.signOut();
}
