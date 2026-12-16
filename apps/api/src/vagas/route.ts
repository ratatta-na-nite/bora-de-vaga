import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import {
  erroSchema,
  fonteSchema,
  resultadoSchema,
  type ErroBusca,
  type ResultadoBusca
} from '@bora/core/contracts';
import { describeError } from '../errors.ts';
import { readCatalog } from '../catalogo.ts';
import { search } from './search.ts';

const filtersSchema = z.object({
  source: fonteSchema.optional(),
  page: z.coerce.number().int().positive(),
  query: z.string().nullable()
});

type ResponseWriter = {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body: string): void;
};

export async function handleVagas(
  req: Pick<IncomingMessage, 'method' | 'url'>,
  res: ResponseWriter,
  load: () => ReturnType<typeof readCatalog>
) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  function send(status: 200, body: ResultadoBusca): void;
  function send(status: 400 | 405 | 503, body: ErroBusca): void;
  function send(status: number, body: ErroBusca | ResultadoBusca) {
    const validated = status === 200 ? resultadoSchema.parse(body) : erroSchema.parse(body);
    res.setHeader(
      'Cache-Control',
      status === 200 ? 'public, max-age=60, s-maxage=300' : 'no-store'
    );
    res.statusCode = status;
    res.end(JSON.stringify(validated));
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return send(405, { erro: 'Use GET.' });
  }

  const params = new URL(req.url ?? '/', 'http://localhost').searchParams;
  const filters = filtersSchema.safeParse({
    source: params.get('fonte') || undefined,
    page: params.get('pagina') ?? 1,
    query: params.get('q')
  });
  if (!filters.success) return send(400, { erro: 'Fonte ou página inválida.' });

  try {
    const catalog = await load();
    if (!catalog) return send(503, { erro: 'Catálogo ainda não sincronizado.' });
    const result = search(catalog, filters.data);
    if (Object.values(result.fontes).every((info) => info.status === 'indisponível')) {
      return send(503, { erro: 'Fonte indisponível nesta atualização.', fontes: result.fontes });
    }
    return send(200, result);
  } catch (error) {
    console.error(describeError(error));
    return send(503, { erro: 'Não foi possível ler o catálogo.' });
  }
}

export default function vagas(req: IncomingMessage, res: ServerResponse) {
  return handleVagas(req, res, readCatalog);
}
