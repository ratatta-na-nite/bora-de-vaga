import assert from 'node:assert/strict';
import test from 'node:test';
import { job } from '../src/vagas.ts';

const fields = { titulo: 'Estágio', url: 'https://example.org/jobs/42' };

test('a identidade inclui o mural e é estável entre coletas', () => {
  const first = job('greenhouse', 'empresa-a', 42, fields);
  assert.equal(first.id, 'greenhouse:empresa-a:42');
  assert.equal(first.id, job('greenhouse', 'empresa-a', '42', fields).id);
  assert.notEqual(first.id, job('greenhouse', 'empresa-b', 42, fields).id);
  assert.equal(job('ciee', null, 42, fields).id, 'ciee:42');
});

test('rejeita anúncio sem identificador, título ou URL HTTPS válida', () => {
  assert.throws(() => job('ciee', null, ' ', fields));
  for (const invalid of [{ titulo: '   ' }, { url: '/42' }, { url: 'http://example.org' }]) {
    assert.throws(() => job('ciee', null, 42, { ...fields, ...invalid }));
  }
});
