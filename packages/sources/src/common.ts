import { z } from 'zod';
import { fold } from '@bora/core/vagas';

export const pageSize = 50;
export { externalIdSchema as externalId } from '@bora/core/contracts';
export const text = z.string().regex(/\S/);
export const optionalText = z.string().nullish();

const states = new Map(
  'AC:Acre;AL:Alagoas;AP:Amapá;AM:Amazonas;BA:Bahia;CE:Ceará;DF:Distrito Federal;ES:Espírito Santo;GO:Goiás;MA:Maranhão;MT:Mato Grosso;MS:Mato Grosso do Sul;MG:Minas Gerais;PA:Pará;PB:Paraíba;PR:Paraná;PE:Pernambuco;PI:Piauí;RJ:Rio de Janeiro;RN:Rio Grande do Norte;RS:Rio Grande do Sul;RO:Rondônia;RR:Roraima;SC:Santa Catarina;SP:São Paulo;SE:Sergipe;TO:Tocantins'
    .split(';')
    .flatMap((pair): [string, string][] => {
      const [uf, name] = pair.split(':');
      return [
        [fold(name), uf],
        [fold(uf), uf]
      ];
    })
);

export function stateCode(value: unknown) {
  return states.get(fold(value)) ?? null;
}

export function internshipTitle(value: unknown) {
  const title = fold(value);
  if (
    /\b(supervisor\w*|orientador\w*|docente|professor\w*|coordenador\w*|preceptor\w*)\b/.test(title)
  )
    return false;
  return /\b(estagio|estagiari[oa]s?|intern|internship)\b/.test(title);
}

export async function getJSON(
  url: string,
  params: Record<string, string | number>
): Promise<unknown> {
  const target = new URL(url);
  for (const [key, value] of Object.entries(params)) target.searchParams.set(key, String(value));
  const response = await fetch(target, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} em ${target.hostname}`);
  return response.json();
}

export function hasMore(offset: number, received: number, total: number, count: number) {
  const end = offset + count;
  if (
    received !== offset ||
    end > total ||
    count > pageSize ||
    (end < total && count !== pageSize)
  ) {
    throw new Error('Paginação inconsistente');
  }
  return end < total;
}
