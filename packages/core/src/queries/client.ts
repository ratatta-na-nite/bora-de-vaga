import type { ZodType } from 'zod';
import { erroSchema } from '../contracts.ts';

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message = 'Busca indisponível.') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function fetchJson<T>(
  url: string,
  schema: ZodType<T>,
  signal?: AbortSignal
): Promise<T> {
  let response: Response;
  let data: unknown;
  try {
    response = await fetch(url, { signal });
    data = await response.json().catch(() => null);
    signal?.throwIfAborted();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, 'Não foi possível conectar à busca.');
  }
  if (!response.ok) {
    const result = erroSchema.safeParse(data);
    throw new ApiError(response.status, result.data?.erro);
  }
  const result = schema.safeParse(data);
  if (!result.success) throw new ApiError(response.status, 'Resposta inválida da busca.');
  return result.data;
}
