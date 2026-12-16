import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TestContext } from 'node:test';
import { pathToFileURL } from 'node:url';
import { job } from '@bora/core/vagas';
import type { Leitura } from '../src/catalogo.ts';

export async function temporaryCatalog(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), 'bora-catalogo-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return pathToFileURL(join(dir, 'catalogo.json'));
}

export const vaga = job('ciee', null, 42, { titulo: 'Estágio', url: 'https://example.org/42' });
export const available = async () => ({ vagas: [vaga], more: false });
export const info = {
  status: 'ok',
  verificadaEm: '2026-12-01T12:00:00Z',
  limitado: false
} as const;
export const unavailable = {
  status: 'indisponível',
  verificadaEm: null,
  limitado: null,
  vagas: []
} satisfies Leitura;
