import assert from 'node:assert/strict';
import test from 'node:test';
import { job } from '@bora/core/vagas';
import { search } from '../../src/vagas/search.ts';
import { info, unavailable } from '../helpers.ts';

function vaga(id: number, titulo: string) {
  return job('ciee', null, id, {
    titulo,
    empresa: 'Exemplo',
    local: 'São Paulo',
    modalidade: 'híbrido',
    url: `https://example.org/${id}`
  });
}

test('busca todas as palavras entre campos, ignorando acentos e caixa', () => {
  const vagas = [vaga(1, 'Estágio em Física'), vaga(2, 'Estágio em Química')];
  const catalog = {
    fontes: { ciee: { vagas, ...info }, gupy: unavailable }
  };
  const result = search(catalog, {
    query: '  fisica   SAO hibrido exemplo',
    source: 'ciee',
    page: 1
  });
  assert.deepEqual(result.vagas, [vagas[0]]);
  assert.deepEqual(result.fontes, { ciee: info });
  assert.equal(result.total, 1);
});

test('ordena por título e ID antes de paginar, sem modificar o catálogo', () => {
  const vagas = [
    vaga(1, 'Zoologia'),
    ...Array.from({ length: 20 }, (_, i) => vaga(30 - i, 'Artes'))
  ];
  const catalog = { fontes: { ciee: { vagas, ...info } } };
  const first = search(catalog, { page: 1 });
  assert.equal(first.total, 21);
  assert.equal(first.paginas, 2);
  assert.equal(first.vagas.length, 20);
  assert.equal(first.vagas[0].id, 'ciee:11');
  assert.equal(vagas[0].id, 'ciee:1');
  assert.deepEqual(search(catalog, { page: 2 }).vagas, [vagas[0]]);
  assert.deepEqual(search(catalog, { page: 3 }).vagas, []);
});
