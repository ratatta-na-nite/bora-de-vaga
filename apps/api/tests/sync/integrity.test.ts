import assert from 'node:assert/strict';
import { mkdir, readFile, utimes, writeFile } from 'node:fs/promises';
import test from 'node:test';
import { sources } from '@bora/sources';
import { readCatalog } from '../../src/catalogo.ts';
import { sync } from '../../src/sync/sync.ts';
import { temporaryCatalog, available, vaga } from '../helpers.ts';

test('mudança no formato da origem preserva o arquivo e libera a próxima execução', async (t) => {
  const file = await temporaryCatalog(t);
  await sync({ ciee: available }, 1, file);
  const previous = await readFile(file);
  t.mock.method(console, 'error', () => {});
  const invalid = (page: number) =>
    sources.ciee(page, async () => ({ content: [{ tipoVaga: 'ESTAGIO' }], last: true }));
  await assert.rejects(sync({ ciee: invalid }, 1, file), /Nenhuma fonte respondeu/);
  assert.deepEqual(await readFile(file), previous);
  await sync({ ciee: async () => ({ vagas: [], more: false }) }, 1, file);
  assert.deepEqual((await readCatalog(file))?.fontes.ciee?.vagas, []);
});

test('uma segunda execução é recusada antes de consultar os portais', async (t) => {
  const file = await temporaryCatalog(t);
  const entered = Promise.withResolvers<void>();
  const gate = Promise.withResolvers<void>();
  const running = sync(
    {
      ciee: async () => {
        entered.resolve();
        await gate.promise;
        return available();
      }
    },
    1,
    file
  );
  await Promise.race([entered.promise, running]);
  const second = t.mock.fn(available);
  try {
    await assert.rejects(sync({ ciee: second }, 1, file), /sincronização em andamento/i);
    assert.equal(second.mock.callCount(), 0);
  } finally {
    gate.resolve();
    await running;
  }
  assert.deepEqual((await readCatalog(file))?.fontes.ciee?.vagas, [vaga]);
});

test('catálogo com estrutura inválida é rejeitado antes de gravar ou consultar fontes', async (t) => {
  const file = await temporaryCatalog(t);
  const broken = JSON.stringify({ fontes: { ciee: { vagas: [{}] } } });
  await writeFile(file, broken);
  const load = t.mock.fn(available);
  await assert.rejects(readCatalog(file));
  await assert.rejects(sync({ ciee: load }, 1, file));
  assert.equal(load.mock.callCount(), 0);
  assert.equal(await readFile(file, 'utf8'), broken);
});

test('bloqueio abandonado por uma execução interrompida permite nova coleta', async (t) => {
  const file = await temporaryCatalog(t);
  const abandoned = new URL(file.href + '.lock');
  await mkdir(abandoned);
  const past = new Date(Date.now() - 120000);
  await utimes(abandoned, past, past);
  await sync({ ciee: available }, 1, file);
  assert.deepEqual((await readCatalog(file))?.fontes.ciee?.vagas, [vaga]);
});

test('falha de validação afeta apenas a fonte com a resposta malformada', async (t) => {
  const file = await temporaryCatalog(t);
  const previous = await sync({ ciee: available }, 1, file);
  t.mock.method(console, 'error', () => {});
  const result = await sync(
    {
      ciee: async () => ({ vagas: [{ ...vaga, id: 'ciee:' }], more: false }),
      gupy: async () => ({ vagas: [], more: false })
    },
    1,
    file
  );
  assert.deepEqual(result.fontes.ciee, { ...previous.fontes.ciee, status: 'desatualizada' });
  assert.equal(result.fontes.gupy?.status, 'ok');
  assert.deepEqual(await readCatalog(file), result);
});
