import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { catalogFile, fontes, readCatalog, refresh } from '../src/catalogo.js';

const maxPages = Number(process.env.PAGINAS_POR_FONTE ?? 2);
if (!Number.isSafeInteger(maxPages) || maxPages < 1) throw new Error('PAGINAS_POR_FONTE deve ser um inteiro positivo');

const catalog = await refresh(await readCatalog(), fontes, maxPages);
for (const [source, detail] of Object.entries(catalog.fontes)) {
  console.log(`${source}: ${detail.vagas.length} vagas, ${detail.status}`);
}
if (!Object.values(catalog.fontes).some(detail => detail.status === 'ok')) {
  throw new Error('Nenhuma fonte respondeu. O catálogo anterior foi preservado.');
}

await mkdir(new URL('.', catalogFile), { recursive: true });
const temporary = new URL(`catalogo-${randomUUID()}.tmp`, catalogFile);
try {
  await writeFile(temporary, JSON.stringify(catalog), 'utf8');
  await rename(temporary, catalogFile);
} finally {
  await rm(temporary, { force: true });
}
