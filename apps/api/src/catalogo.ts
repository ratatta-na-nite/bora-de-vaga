import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { estadoFonteSchema, fonteSchema, vagaSchema } from '@bora/core/contracts';

const leituraSchema = z.intersection(estadoFonteSchema, z.object({ vagas: z.array(vagaSchema) }));
export const catalogoSchema = z
  .object({
    fontes: z.partialRecord(fonteSchema, leituraSchema)
  })
  .refine(
    ({ fontes }) =>
      Object.entries(fontes).every(
        ([name, info]) =>
          (info.status !== 'indisponível' || info.vagas.length === 0) &&
          info.vagas.every((vaga) => vaga.fonte === name) &&
          new Set(info.vagas.map((vaga) => vaga.id)).size === info.vagas.length
      ),
    'Origem ou identidade inconsistente no catálogo'
  );

export type Leitura = z.infer<typeof leituraSchema>;
export type Catalogo = z.infer<typeof catalogoSchema>;
export const catalogFile = pathToFileURL(resolve('data/catalogo.json'));

export async function readCatalog(file = catalogFile): Promise<Catalogo | null> {
  try {
    return catalogoSchema.parse(JSON.parse(await readFile(file, 'utf8')));
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null;
    throw error;
  }
}

export async function writeCatalog(catalog: Catalogo, file = catalogFile) {
  const validated = catalogoSchema.parse(catalog);
  await mkdir(new URL('.', file), { recursive: true });
  const temporary = new URL(`catalogo-${randomUUID()}.tmp`, file);
  try {
    await writeFile(temporary, JSON.stringify(validated), 'utf8');
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}
