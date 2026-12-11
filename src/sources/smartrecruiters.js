import { getJSON, internshipTitle, job, pageSize, rows, stateCode } from './common.js';

const board = 'BoschGroup';

export async function smartrecruiters(page, get = getJSON) {
  const offset = page * pageSize;
  const data = await get(`https://api.smartrecruiters.com/v1/companies/${board}/postings`, {
    country: 'br', q: 'estágio', limit: pageSize, offset
  });
  const items = rows(data.content);
  if (!Number.isInteger(data.totalFound) || data.offset !== offset) throw new Error('Paginação inválida do SmartRecruiters');
  const vagas = items.filter(row =>
    row.location?.country?.toLowerCase() === 'br' &&
    (row.typeOfEmployment?.id === 'intern' || internshipTitle(row.name))
  ).map(row => {
    const local = row.location;
    return job('smartrecruiters', board, row.id, {
      titulo: row.name, empresa: row.company?.name || 'Bosch',
      local: [local.city, local.region].filter(Boolean).join(', ') || null,
      uf: stateCode(local.region),
      modalidade: local.hybrid ? 'híbrido' : local.remote ? 'remoto' : null,
      publicadaEm: row.releasedDate || null,
      url: `https://jobs.smartrecruiters.com/${board}/${row.id}`
    });
  });
  const more = offset + items.length < data.totalFound;
  if (more && items.length !== pageSize) throw new Error('Página incompleta do SmartRecruiters');
  return { vagas, more };
}
