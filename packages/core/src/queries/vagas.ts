import { resultadoSchema } from '../contracts.ts';
import { fetchJson } from './client.ts';

export { ApiError } from './client.ts';

export function buscarVagas(params: URLSearchParams, signal?: AbortSignal) {
  return fetchJson(`/api/vagas?${params}`, resultadoSchema, signal);
}
