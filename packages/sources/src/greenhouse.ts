import { z } from 'zod';
import { fold, job } from '@bora/core/vagas';
import { externalId, getJSON, internshipTitle, optionalText, stateCode, text } from './common.ts';

const board = 'candidaturasdirecionadasxpinc';
const listing = z.object({
  jobs: z.array(
    z.object({
      id: externalId,
      title: text,
      location: z.object({ name: text }),
      absolute_url: z.url({ protocol: /^https$/ }),
      first_published: optionalText,
      application_deadline: z
        .string()
        .refine((value) => Number.isFinite(Date.parse(value)))
        .nullish()
    })
  )
});

export async function greenhouse(_page: number, get = getJSON) {
  const data = listing.parse(
    await get(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs`, {})
  );
  const vagas = [];
  for (const row of data.jobs) {
    if (!internshipTitle(row.title)) continue;
    if (row.application_deadline && Date.parse(row.application_deadline) < Date.now()) continue;
    const local = row.location.name;
    const uf = local.split(/[,/]/).map(stateCode).find(Boolean) ?? null;
    if (!uf && !/\b(brazil|brasil)\b/.test(fold(local))) continue;
    vagas.push(
      job('greenhouse', board, row.id, {
        titulo: row.title,
        empresa: 'XP Inc.',
        local,
        uf,
        publicadaEm: row.first_published || null,
        url: row.absolute_url
      })
    );
  }
  return { vagas, more: false };
}
