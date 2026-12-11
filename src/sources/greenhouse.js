import { fold, getJSON, internshipTitle, job, rows, stateCode } from './common.js';

const board = 'candidaturasdirecionadasxpinc';

export async function greenhouse(_page, get = getJSON) {
  const data = await get(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs`, {});
  const vagas = [];
  for (const row of rows(data.jobs)) {
    if (!internshipTitle(row.title)) continue;
    if (row.application_deadline && Date.parse(row.application_deadline) < Date.now()) continue;
    const local = row.location?.name ?? '';
    const parts = local.split(/[,/]/).map(part => part.trim()).filter(Boolean);
    const uf = parts.map(stateCode).find(Boolean) ?? null;
    if (!uf && !/\b(brazil|brasil)\b/.test(fold(local))) continue;
    vagas.push(job('greenhouse', board, row.id, {
      titulo: row.title, empresa: 'XP Inc.', local, uf,
      publicadaEm: row.first_published || null, url: row.absolute_url
    }));
  }
  return { vagas, more: false };
}
