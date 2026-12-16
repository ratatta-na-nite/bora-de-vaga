import assert from 'node:assert/strict';
import test from 'node:test';
import { readCatalog } from '../../src/catalogo.ts';
import { sync } from '../../src/sync/sync.ts';
import { temporaryCatalog, available, vaga } from '../helpers.ts';
import { readFile, readdir } from 'node:fs/promises';
const failed = async () => {
  throw new Error('Falha simulada');
};

test('sincronizações repetidas substituem o arquivo sem duplicar vagas ou deixar temporários', async (t) => {
  const file = await temporaryCatalog(t);
  assert.equal(await readCatalog(file), null);
  await sync({ ciee: available }, 2, file);
  await sync({ ciee: available }, 2, file);
  assert.deepEqual((await readCatalog(file))?.fontes.ciee?.vagas, [vaga]);
  assert.deepEqual(await readdir(new URL('.', file)), ['catalogo.json']);
});

test('falha total preserva o conteúdo original do arquivo', async (t) => {
  const file = await temporaryCatalog(t);
  await sync({ ciee: available }, 1, file);
  const previous = await readFile(file);
  t.mock.method(console, 'error', () => {});
  await assert.rejects(sync({ ciee: failed }, 1, file), /Nenhuma fonte respondeu/);
  assert.deepEqual(await readFile(file), previous);
});

test('uma fonte sem histórico pode falhar sem impedir a gravação das demais', async (t) => {
  const file = await temporaryCatalog(t);
  t.mock.method(console, 'error', () => {});
  await sync({ ciee: available, gupy: failed }, 1, file);
  const catalog = await readCatalog(file);
  assert.ok(catalog);
  const { fontes } = catalog;
  assert.equal(fontes.ciee?.status, 'ok');
  assert.deepEqual(fontes.gupy, {
    status: 'indisponível',
    verificadaEm: null,
    limitado: null,
    vagas: []
  });
});

test('limite inválido interrompe a execução antes da primeira coleta', async (t) => {
  const file = await temporaryCatalog(t);
  await assert.rejects(sync({ ciee: () => assert.fail() }, 0, file), /inteiro positivo/);
  assert.equal(await readCatalog(file), null);
});
