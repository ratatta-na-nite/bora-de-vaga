import assert from 'node:assert/strict';
import test from 'node:test';
import { buscarVagas } from '../src/queries/vagas.ts';

test('cliente rejeita sucesso sem o contrato de busca', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ foo: 1 }));
  await assert.rejects(buscarVagas(new URLSearchParams()), /resposta inválida/i);
});

test('cliente preserva o status sem expor o HTML de erro do servidor', async (t) => {
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('<html>Bad Gateway</html>', { status: 502 })
  );
  await assert.rejects(buscarVagas(new URLSearchParams()), {
    name: 'ApiError',
    status: 502,
    message: 'Busca indisponível.'
  });
});

test('preserva mensagens válidas da API e traduz falhas de conexão', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ erro: 'Use GET.' }, { status: 405 })
  );
  await assert.rejects(buscarVagas(new URLSearchParams()), {
    name: 'ApiError',
    status: 405,
    message: 'Use GET.'
  });
  fetchMock.mock.mockImplementation(async () => {
    throw new TypeError('fetch failed');
  });
  await assert.rejects(buscarVagas(new URLSearchParams()), {
    name: 'ApiError',
    status: 0,
    message: 'Não foi possível conectar à busca.'
  });
});

test('cancelamento não vira erro de conexão', async (t) => {
  const controller = new AbortController();
  controller.abort();
  t.mock.method(globalThis, 'fetch', async () => {
    controller.signal.throwIfAborted();
  });
  await assert.rejects(buscarVagas(new URLSearchParams(), controller.signal), {
    name: 'AbortError'
  });
});
