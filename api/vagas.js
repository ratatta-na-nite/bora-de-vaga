import { fontes, readCatalog } from '../src/catalogo.js';
import { fold } from '../src/sources/common.js';

const pageSize = 20;

export default async function vagas(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const send = (status, value) => {
    res.statusCode = status;
    res.end(JSON.stringify(value));
  };
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return send(405, { erro: 'Use GET.' });
  }
  const params = new URL(req.url, 'http://localhost').searchParams;
  const source = params.get('fonte');
  const page = Number(params.get('pagina') ?? 1);
  if ((source && !Object.hasOwn(fontes, source)) || !Number.isSafeInteger(page) || page < 1) {
    return send(400, { erro: 'Fonte ou página inválida.' });
  }

  try {
    const catalog = await readCatalog();
    if (!catalog) return send(503, { erro: 'Catálogo ainda não sincronizado.' });
    const words = fold(params.get('q')).split(/\s+/).filter(Boolean);
    const results = [];
    const status = {};
    for (const [name, { vagas: jobs, ...info }] of Object.entries(catalog.fontes)) {
      if (source && name !== source) continue;
      status[name] = info;
      for (const job of jobs) {
        const searchable = fold([job.titulo, job.empresa, job.local, job.uf, job.modalidade].join(' '));
        if (words.every(word => searchable.includes(word))) results.push(job);
      }
    }
    if (Object.values(status).every(info => info.status === 'indisponível')) {
      return send(503, { erro: 'Fonte indisponível nesta atualização.', fontes: status });
    }
    results.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR') || a.id.localeCompare(b.id));
    const start = (page - 1) * pageSize;
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
    return send(200, {
      pagina: page, paginas: Math.ceil(results.length / pageSize), total: results.length,
      fontes: status, vagas: results.slice(start, start + pageSize)
    });
  } catch (error) {
    console.error(error.message);
    return send(503, { erro: 'Não foi possível ler o catálogo.' });
  }
}
