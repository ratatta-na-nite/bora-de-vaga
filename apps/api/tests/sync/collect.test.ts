import assert from 'node:assert/strict';
import test from 'node:test';
import { collect, refresh } from '../../src/sync/collect.ts';
import { info, vaga } from '../helpers.ts';

test('paginação substitui duplicatas e informa quando restam páginas', async () => {
  const result = await collect(
    async (page) => ({ vagas: [{ ...vaga, titulo: String(page) }], more: true }),
    2,
    'ciee'
  );
  assert.deepEqual(result.vagas, [{ ...vaga, titulo: '1' }]);
  assert.equal(result.limitado, true);
});

test('falha na segunda página conserva a coleta anterior e a data original', async (t) => {
  t.mock.method(console, 'error', () => {});
  const old = { ...info, vagas: [vaga] };
  const result = await refresh(
    { fontes: { ciee: old } },
    {
      ciee: async (page) => {
        if (page > 0) throw new Error('Falha simulada');
        return { vagas: [{ ...vaga, titulo: 'parcial' }], more: true };
      },
      gupy: async () => ({ vagas: [], more: false })
    },
    2
  );
  assert.deepEqual(result.fontes.ciee, { ...old, status: 'desatualizada' });
  assert.equal(result.fontes.gupy?.status, 'ok');
});
