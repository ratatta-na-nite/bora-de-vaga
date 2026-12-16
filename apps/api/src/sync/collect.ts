import { z } from 'zod';
import { fonteSchema, vagaSchema, type Fonte, type Vaga } from '@bora/core/contracts';
import type { LoadPage } from '@bora/sources';
import type { Catalogo, Leitura } from '../catalogo.ts';
import { describeError } from '../errors.ts';

export type Sources = Partial<Record<Fonte, LoadPage>>;
const pageSchema = z.object({ vagas: z.array(vagaSchema), more: z.boolean() });

export async function collect(loadPage: LoadPage, maxPages: number, source: Fonte) {
  const jobs = new Map<string, Vaga>();
  for (let page = 0; page < maxPages; page++) {
    const { vagas, more } = pageSchema.parse(await loadPage(page));
    for (const vaga of vagas) {
      if (vaga.fonte !== source) throw new Error('Vaga de outra fonte');
      jobs.set(vaga.id, vaga);
    }
    if (!more || page + 1 === maxPages) {
      return { verificadaEm: new Date().toISOString(), limitado: more, vagas: [...jobs.values()] };
    }
  }
  throw new Error('Limite de páginas inválido');
}

async function refreshSource(
  name: Fonte,
  loadPage: LoadPage,
  maxPages: number,
  previous: Catalogo | null
): Promise<Leitura> {
  try {
    return { ...(await collect(loadPage, maxPages, name)), status: 'ok' };
  } catch (error) {
    console.error(`${name}: ${describeError(error)}`);
    const saved = previous?.fontes[name];
    if (saved?.verificadaEm) return { ...saved, status: 'desatualizada' };
    return { status: 'indisponível', verificadaEm: null, limitado: null, vagas: [] };
  }
}

export async function refresh(
  previous: Catalogo | null,
  sources: Sources,
  maxPages: number
): Promise<Catalogo> {
  const entries = await Promise.all(
    Object.entries(sources).map(async ([key, loadPage]) => {
      const name = fonteSchema.parse(key);
      return [name, await refreshSource(name, loadPage, maxPages, previous)] as const;
    })
  );
  return { fontes: Object.fromEntries(entries) };
}
