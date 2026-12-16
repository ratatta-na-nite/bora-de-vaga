import { z } from 'zod';
import { job } from '@bora/core/vagas';
import {
  externalId,
  getJSON,
  hasMore,
  internshipTitle,
  optionalText,
  pageSize,
  stateCode,
  text
} from './common.ts';

const board = 'BoschGroup';
const listing = z.object({
  totalFound: z.int().nonnegative(),
  offset: z.int().nonnegative(),
  content: z.array(
    z.object({
      id: externalId,
      name: text,
      location: z.object({
        country: text,
        city: optionalText,
        region: optionalText,
        remote: z.boolean().nullish(),
        hybrid: z.boolean().nullish()
      }),
      typeOfEmployment: z.object({ id: optionalText }).nullish(),
      company: z.object({ name: optionalText }).nullish(),
      releasedDate: optionalText
    })
  )
});

export async function smartrecruiters(page: number, get = getJSON) {
  const offset = page * pageSize;
  const data = listing.parse(
    await get(`https://api.smartrecruiters.com/v1/companies/${board}/postings`, {
      country: 'br',
      q: 'estágio',
      limit: pageSize,
      offset
    })
  );
  const more = hasMore(offset, data.offset, data.totalFound, data.content.length);
  const vagas = data.content
    .filter(
      (row) =>
        row.location.country.toLowerCase() === 'br' &&
        (row.typeOfEmployment?.id === 'intern' || internshipTitle(row.name))
    )
    .map((row) => {
      const local = row.location;
      return job('smartrecruiters', board, row.id, {
        titulo: row.name,
        empresa: row.company?.name || 'Bosch',
        local: [local.city, local.region].filter(Boolean).join(', ') || null,
        uf: stateCode(local.region),
        modalidade: local.hybrid ? 'híbrido' : local.remote ? 'remoto' : null,
        publicadaEm: row.releasedDate || null,
        url: `https://jobs.smartrecruiters.com/${board}/${row.id}`
      });
    });
  return { vagas, more };
}
