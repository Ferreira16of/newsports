// New Sports — testes do tratamento de erro da camada de API do frontend.
// Cobre o bug "[object Object]": quando o corpo de erro vinha com `error`
// como objeto (ex.: 404 NOT_FOUND da Vercel), a mensagem do ApiError virava
// "[object Object]" e era renderizada na tela.
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, errorMessage, getArticle, getMatch } from '../src/lib/api.js';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function mockFetch(response: Response): void {
  globalThis.fetch = (async () => response) as typeof fetch;
}

describe('errorMessage — nunca devolve "[object Object]"', () => {
  it('extrai a mensagem de um Error', () => {
    assert.equal(errorMessage(new Error('Partida indisponível.')), 'Partida indisponível.');
  });

  it('extrai a mensagem de um ApiError', () => {
    assert.equal(errorMessage(new ApiError(404, 'Matéria não encontrada.')), 'Matéria não encontrada.');
  });

  it('devolve a própria string quando o erro é string', () => {
    assert.equal(errorMessage('Falha de rede.'), 'Falha de rede.');
  });

  it('extrai message de objeto simples', () => {
    assert.equal(errorMessage({ message: 'Calendário indisponível.' }), 'Calendário indisponível.');
  });

  it('extrai message aninhada de objeto error (formato Vercel 404)', () => {
    assert.equal(
      errorMessage({ error: { code: 'NOT_FOUND', message: 'The requested resource could not be found.' } }),
      'The requested resource could not be found.',
    );
  });

  it('usa o fallback para objeto sem mensagem legível', () => {
    assert.equal(errorMessage({ code: 'NOT_FOUND' }), 'Não foi possível carregar os dados. Tente novamente.');
    assert.equal(errorMessage({ error: { code: 'NOT_FOUND' } }, 'Falha ao carregar.'), 'Falha ao carregar.');
  });

  it('usa o fallback para null, undefined e número', () => {
    assert.equal(errorMessage(null), 'Não foi possível carregar os dados. Tente novamente.');
    assert.equal(errorMessage(undefined, 'Sem dados.'), 'Sem dados.');
    assert.equal(errorMessage(500, 'Falha.'), 'Falha.');
  });

  it('detecta mensagem já corrompida "[object Object]" e usa o fallback', () => {
    assert.equal(errorMessage(new Error('[object Object]'), 'Não conseguimos carregar esta partida.'), 'Não conseguimos carregar esta partida.');
    assert.equal(errorMessage('[object Object]'), 'Não foi possível carregar os dados. Tente novamente.');
  });
});

describe('request() — corpo de erro não-JSON ou com error objeto', () => {
  it('corpo de erro HTML (404 da Vercel) mantém a mensagem padrão legível', async () => {
    mockFetch(new Response('<!DOCTYPE html><html><body>404 Not Found</body></html>', {
      status: 404,
      headers: { 'content-type': 'text/html' },
    }));
    await assert.rejects(
      () => getArticle('qualquer-slug'),
      (err: unknown) => {
        assert.ok(err instanceof ApiError);
        assert.equal((err as ApiError).status, 404);
        assert.equal((err as ApiError).message, 'Falha ao carregar dados (404).');
        assert.ok(!(err as ApiError).message.includes('[object Object]'));
        return true;
      },
    );
  });

  it('body.error como objeto (Vercel NOT_FOUND) rende a mensagem aninhada, não "[object Object]"', async () => {
    mockFetch(new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'This deployment cannot be found.' } }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    }));
    await assert.rejects(
      () => getMatch('espn-401899506'),
      (err: unknown) => {
        assert.ok(err instanceof ApiError);
        assert.equal((err as ApiError).message, 'This deployment cannot be found.');
        return true;
      },
    );
  });

  it('body.error como objeto sem message rende a mensagem padrão', async () => {
    mockFetch(new Response(JSON.stringify({ error: { code: 'NOT_FOUND' } }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    }));
    await assert.rejects(
      () => getArticle('qualquer-slug'),
      (err: unknown) => {
        assert.ok(err instanceof ApiError);
        assert.equal((err as ApiError).message, 'Falha ao carregar dados (404).');
        return true;
      },
    );
  });

  it('body.error como string continua funcionando', async () => {
    mockFetch(new Response(JSON.stringify({ error: 'Partida não encontrada.' }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    }));
    await assert.rejects(
      () => getMatch('espn-401899506'),
      (err: unknown) => {
        assert.ok(err instanceof ApiError);
        assert.equal((err as ApiError).message, 'Partida não encontrada.');
        return true;
      },
    );
  });
});
