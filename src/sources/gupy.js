import { fold, getJSON, job, pageSize, rows, stateCode } from './common.js';

export async function gupy(page, get = getJSON) {
  const offset = page * pageSize;
  const data = await get('https://portal.gupy.io/api/job-search/jobs', {
    jobName: 'estagio', limit: pageSize, offset
  });
  const items = rows(data.data);
  const total = data.pagination?.total;
  if (!Number.isInteger(total) || data.pagination.offset !== offset) throw new Error('Paginação inválida da Gupy');
  const modalidades = { hybrid: 'híbrido', remote: 'remoto', 'on-site': 'presencial' };
  const vagas = items.filter(row => {
    if (row.type !== 'vacancy_type_internship') return false;
    if (row.country && !['br', 'brasil', 'brazil'].includes(fold(row.country))) return false;
    return stateCode(row.state) || (!row.state && row.workplaceType === 'remote');
  }).map(row =>
    job('gupy', null, row.id, {
      titulo: row.name,
      empresa: row.careerPageName || null,
      local: [row.city, row.state].filter(Boolean).join(', ') || null,
      uf: stateCode(row.state), modalidade: modalidades[row.workplaceType] ?? null,
      publicadaEm: row.publishedDate || null, url: row.jobUrl
    })
  );
  const more = offset + items.length < total;
  if (more && items.length !== pageSize) throw new Error('Página incompleta da Gupy');
  return { vagas, more };
}
