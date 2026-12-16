import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { lock } from 'proper-lockfile';
import { catalogFile, readCatalog, writeCatalog } from '../catalogo.ts';
import { refresh, type Sources } from './collect.ts';

async function acquireLock(file: URL) {
  await mkdir(new URL('.', file), { recursive: true });
  try {
    return await lock(fileURLToPath(file), { realpath: false, stale: 60000, update: 10000 });
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ELOCKED') {
      throw new Error('Já existe uma sincronização em andamento para este catálogo.');
    }
    throw error;
  }
}

export async function sync(sources: Sources, maxPages: number, file = catalogFile) {
  if (!Number.isSafeInteger(maxPages) || maxPages < 1) {
    throw new Error('PAGINAS_POR_FONTE deve ser um inteiro positivo');
  }
  const release = await acquireLock(file);
  try {
    const catalog = await refresh(await readCatalog(file), sources, maxPages);
    if (!Object.values(catalog.fontes).some((detail) => detail.status === 'ok')) {
      throw new Error('Nenhuma fonte respondeu. O catálogo anterior foi preservado.');
    }
    await writeCatalog(catalog, file);
    return catalog;
  } finally {
    await release();
  }
}
