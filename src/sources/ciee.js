import { getJSON, job, pageSize, rows, stateCode } from './common.js';

export async function ciee(page, get = getJSON) {
  const data = await get('https://api.ciee.org.br/vagas/vitrine-vaga/publicadas', {
    page, size: pageSize, sort: 'codigoVaga,desc', tipoVaga: 'ESTAGIO'
  });
  const vagas = rows(data.content).filter(row => row.tipoVaga === 'ESTAGIO').map(row => {
    const area = row.areaAtuacao || row.areaProfissional;
    return job('ciee', null, row.codigoVaga, {
      titulo: area ? `Estágio · ${area}` : 'Estágio',
      empresa: row.nomeEmpresa || null,
      local: [row.local?.cidade, row.local?.uf].filter(Boolean).join(', ') || null,
      uf: stateCode(row.local?.uf),
      bolsa: row.tipoValorBolsa === 'FIXO' && Number.isFinite(row.bolsaAuxilio)
        ? { valor: row.bolsaAuxilio, periodicidade: row.tipoAuxilioBolsa || null, moeda: 'BRL' } : null,
      url: `https://portal.ciee.org.br/vitrine_brasil/?codigoVaga=${row.codigoVaga}`
    });
  });
  if (typeof data.last !== 'boolean') throw new Error('Paginação inválida do CIEE');
  return { vagas, more: !data.last };
}
