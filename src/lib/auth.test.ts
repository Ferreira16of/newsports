// New Sports — testes da autenticação (fase 2).
// Cobre as funções puras de lib/auth-utils.ts: validação do formulário,
// tradução de erros do Supabase para pt-BR, token e logout.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getAccessToken, isValidEmail, signOutUser, translateAuthError, validateAuthInput } from './auth-utils.js';

describe('isValidEmail', () => {
  it('aceita e-mails comuns', () => {
    assert.equal(isValidEmail('voce@exemplo.com'), true);
    assert.equal(isValidEmail('  nome.sobrenome+tag@sub.dominio.com.br '), true);
  });

  it('rejeita e-mails inválidos', () => {
    assert.equal(isValidEmail(''), false);
    assert.equal(isValidEmail('sem-arroba'), false);
    assert.equal(isValidEmail('a@b'), false);
    assert.equal(isValidEmail('a@b.'), false);
    assert.equal(isValidEmail('a b@c.com'), false);
  });
});

describe('validateAuthInput', () => {
  it('não aponta erro com e-mail válido e senha de 6+', () => {
    assert.deepEqual(validateAuthInput('voce@exemplo.com', 'senha123'), {});
  });

  it('aponta e-mail inválido e senha curta em pt-BR', () => {
    const errors = validateAuthInput('ruim', '123');
    assert.equal(errors.email, 'Digite um e-mail válido.');
    assert.equal(errors.password, 'A senha precisa ter pelo menos 6 caracteres.');
  });

  it('aceita senha com exatamente 6 caracteres', () => {
    assert.deepEqual(validateAuthInput('voce@exemplo.com', '123456'), {});
  });

  it('aponta confirmação diferente na criação de conta', () => {
    const errors = validateAuthInput('voce@exemplo.com', 'senha123', 'outra123');
    assert.equal(errors.confirmPassword, 'As senhas não coincidem.');
    assert.deepEqual(validateAuthInput('voce@exemplo.com', 'senha123', 'senha123'), {});
  });
});

describe('translateAuthError', () => {
  it('traduz os erros comuns do Supabase', () => {
    assert.equal(
      translateAuthError(new Error('Invalid login credentials')),
      'E-mail ou senha incorretos. Confira os dados e tente novamente.',
    );
    assert.equal(
      translateAuthError(new Error('Email not confirmed')),
      'Você ainda não confirmou seu e-mail. Abra o link enviado para a sua caixa de entrada.',
    );
    assert.equal(
      translateAuthError(new Error('User already registered')),
      'Já existe uma conta com esse e-mail. Tente entrar.',
    );
    assert.equal(
      translateAuthError(new Error('Password should be at least 6 characters')),
      'A senha precisa ter pelo menos 6 caracteres.',
    );
    assert.equal(
      translateAuthError(new Error('Email rate limit exceeded')),
      'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
    );
  });

  it('nunca devolve "[object Object]" para erro desconhecido', () => {
    const msg = translateAuthError({ error: { code: 'X', message: 'boom' } });
    assert.equal(typeof msg, 'string');
    assert.notEqual(msg, '[object Object]');
    assert.ok(msg.length > 0);
  });
});

describe('getAccessToken / signOutUser', () => {
  it('devolve o access token da sessão e null sem sessão ou sem cliente', async () => {
    const withSession = {
      auth: { getSession: async () => ({ data: { session: { access_token: 'tok123' } } }) },
    } as unknown as SupabaseClient;
    assert.equal(await getAccessToken(withSession), 'tok123');

    const withoutSession = {
      auth: { getSession: async () => ({ data: { session: null } }) },
    } as unknown as SupabaseClient;
    assert.equal(await getAccessToken(withoutSession), null);
    assert.equal(await getAccessToken(null), null);
  });

  it('logout chama signOut do cliente e não quebra sem cliente', async () => {
    let called = false;
    const client = {
      auth: { signOut: async () => { called = true; } },
    } as unknown as SupabaseClient;
    await signOutUser(client);
    assert.equal(called, true);
    await signOutUser(null);
  });
});
