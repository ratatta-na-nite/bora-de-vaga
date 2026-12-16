import assert from 'node:assert/strict';
import test from 'node:test';
import { handleVagas } from '../../src/vagas/route.ts';
import type { Catalogo } from '../../src/catalogo.ts';
import { info, unavailable, vaga } from '../helpers.ts';

async function request(query: string, load: () => Promise<Catalogo | null>, method = 'GET') {
  const headers: Record<string, string> = {};
  let body: unknown;
  const res = {
    statusCode: 0,
    setHeader(name: string, value: string) {
      headers[name] = value;
    },
    end(text: string) {
      body = JSON.parse(text);
    }
  };
  await handleVagas({ method, url: '/api/vagas' + query }, res, load);
  return { status: res.statusCode, headers, body };
}

test('rejeita métodos e filtros inválidos antes de ler o catálogo', async () => {
  const post = await request('', assert.fail, 'POST');
  assert.equal(post.status, 405);
  assert.equal(post.headers.Allow, 'GET');
  for (const query of ['?pagina=0', '?pagina=1.5', '?pagina=abc', '?fonte=constructor']) {
    const result = await request(query, assert.fail);
    assert.equal(result.status, 400);
    assert.equal(result.headers['Cache-Control'], 'no-store');
  }
});

test('responde 503 para catálogo ausente ou fonte sem histórico', async () => {
  assert.equal((await request('', async () => null)).status, 503);
  const load = async () => ({ fontes: { ciee: { ...info, vagas: [] }, gupy: unavailable } });
  const result = await request('?fonte=gupy', load);
  assert.equal(result.status, 503);
  assert.equal(result.headers['Cache-Control'], 'no-store');
  assert.deepEqual(result.body, {
    erro: 'Fonte indisponível nesta atualização.',
    fontes: { gupy: { status: 'indisponível', verificadaEm: null, limitado: null } }
  });
  assert.equal((await request('', load)).status, 200);
});

test('mantém a consulta desatualizada e só permite cache no sucesso', async () => {
  const saved = { ...info, status: 'desatualizada' } as const;
  const result = await request('?q=estagio', async () => ({
    fontes: { ciee: { ...saved, vagas: [vaga] } }
  }));
  assert.equal(result.status, 200);
  assert.equal(result.headers['Content-Type'], 'application/json; charset=utf-8');
  assert.equal(result.headers['Cache-Control'], 'public, max-age=60, s-maxage=300');
  assert.deepEqual(result.body, {
    pagina: 1,
    paginas: 1,
    total: 1,
    fontes: { ciee: saved },
    vagas: [vaga]
  });
});

test('não publica nem permite cache de resultados fora do contrato', async (t) => {
  t.mock.method(console, 'error', () => {});
  const load = async () => ({ fontes: { ciee: { ...info, vagas: [{ ...vaga, titulo: '' }] } } });
  const result = await request('', load);
  assert.equal(result.status, 503);
  assert.equal(result.headers['Cache-Control'], 'no-store');
  assert.deepEqual(result.body, { erro: 'Não foi possível ler o catálogo.' });
});
