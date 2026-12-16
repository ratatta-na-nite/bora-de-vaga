import { z } from 'zod';
import type { Vaga } from '@bora/core/contracts';
import { fold, job } from '@bora/core/vagas';
import { externalId, getJSON, hasMore, optionalText, pageSize, stateCode, text } from './common.ts';

const listing = z.object({
  pagination: z.object({ total: z.int().nonnegative(), offset: z.int().nonnegative() }),
  data: z.array(
    z.object({
      id: externalId,
      name: text,
      type: text,
      jobUrl: z.url({ protocol: /^https$/ }),
      careerPageName: optionalText,
      country: optionalText,
      state: optionalText,
      city: optionalText,
      workplaceType: optionalText,
      publishedDate: optionalText
    })
  )
});
const modalidades: Record<string, Vaga['modalidade']> = {
  hybrid: 'híbrido',
  remote: 'remoto',
  'on-site': 'presencial'
};

export async function gupy(page: number, get = getJSON) {
  const offset = page * pageSize;
  const { data, pagination } = listing.parse(
    await get('https://portal.gupy.io/api/job-search/jobs', {
      jobName: 'estagio',
      limit: pageSize,
      offset
    })
  );
  const more = hasMore(offset, pagination.offset, pagination.total, data.length);
  const vagas = data
    .filter((row) => {
      if (row.type !== 'vacancy_type_internship') return false;
      if (row.country && !['br', 'brasil', 'brazil'].includes(fold(row.country))) return false;
      return stateCode(row.state) || (!row.state && row.workplaceType === 'remote');
    })
    .map((row) =>
      job('gupy', null, row.id, {
        titulo: row.name,
        empresa: row.careerPageName || null,
        local: [row.city, row.state].filter(Boolean).join(', ') || null,
        uf: stateCode(row.state),
        modalidade: modalidades[row.workplaceType ?? ''] ?? null,
        publicadaEm: row.publishedDate || null,
        url: row.jobUrl
      })
    );
  return { vagas, more };
}
