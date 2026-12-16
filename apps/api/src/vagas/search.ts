import { pageSize, type Fonte, type ResultadoBusca, type Vaga } from '@bora/core/contracts';
import { fold } from '@bora/core/vagas';
import type { Catalogo } from '../catalogo.ts';

interface Filters {
  source?: Fonte;
  page: number;
  query?: string | null;
}

export function search(catalog: Catalogo, { source, page, query }: Filters): ResultadoBusca {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const results: Vaga[] = [];
  const status: ResultadoBusca['fontes'] = {};
  for (const name of Object.keys(catalog.fontes) as Fonte[]) {
    const detail = catalog.fontes[name];
    if (!detail || (source && name !== source)) continue;
    const { vagas, ...info } = detail;
    status[name] = info;
    for (const job of vagas) {
      const searchable = fold(
        [job.titulo, job.empresa, job.local, job.uf, job.modalidade].join(' ')
      );
      if (words.every((word) => searchable.includes(word))) results.push(job);
    }
  }
  results.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR') || a.id.localeCompare(b.id));
  const start = (page - 1) * pageSize;
  return {
    pagina: page,
    paginas: Math.ceil(results.length / pageSize),
    total: results.length,
    fontes: status,
    vagas: results.slice(start, start + pageSize)
  };
}
