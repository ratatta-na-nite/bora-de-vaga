import { z } from 'zod';
import { job } from '@bora/core/vagas';
import { externalId, getJSON, optionalText, pageSize, stateCode, text } from './common.ts';

const listing = z.object({
  number: z.int().nonnegative().optional(),
  numberOfElements: z.int().nonnegative().optional(),
  totalPages: z.int().nonnegative().optional(),
  last: z.boolean(),
  content: z
    .array(
      z.object({
        codigoVaga: externalId,
        tipoVaga: text,
        nomeEmpresa: optionalText,
        areaAtuacao: optionalText,
        areaProfissional: optionalText,
        tipoValorBolsa: optionalText,
        tipoAuxilioBolsa: optionalText,
        bolsaAuxilio: z.number().nullish(),
        local: z.object({ cidade: optionalText, uf: optionalText }).nullish()
      })
    )
    .max(pageSize)
});

export async function ciee(page: number, get = getJSON) {
  const data = listing.parse(
    await get('https://api.ciee.org.br/vagas/vitrine-vaga/publicadas', {
      page,
      size: pageSize,
      sort: 'codigoVaga,desc',
      tipoVaga: 'ESTAGIO'
    })
  );
  if (
    (data.number !== undefined && data.number !== page) ||
    (data.numberOfElements !== undefined && data.numberOfElements !== data.content.length) ||
    (data.totalPages !== undefined && data.last !== page + 1 >= data.totalPages) ||
    (!data.last && data.content.length !== pageSize)
  ) {
    throw new Error('Página incompleta ou incorreta do CIEE');
  }
  const vagas = data.content
    .filter((row) => row.tipoVaga === 'ESTAGIO')
    .map((row) => {
      const area = row.areaAtuacao || row.areaProfissional;
      return job('ciee', null, row.codigoVaga, {
        titulo: area ? `Estágio · ${area}` : 'Estágio',
        empresa: row.nomeEmpresa || null,
        local: [row.local?.cidade, row.local?.uf].filter(Boolean).join(', ') || null,
        uf: stateCode(row.local?.uf),
        bolsa:
          row.tipoValorBolsa === 'FIXO' && row.bolsaAuxilio != null
            ? { valor: row.bolsaAuxilio, periodicidade: row.tipoAuxilioBolsa || null, moeda: 'BRL' }
            : null,
        url: `https://portal.ciee.org.br/vitrine_brasil/?codigoVaga=${row.codigoVaga}`
      });
    });
  return { vagas, more: !data.last };
}
