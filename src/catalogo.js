import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ciee } from './sources/ciee.js';
import { gupy } from './sources/gupy.js';
import { greenhouse } from './sources/greenhouse.js';
import { smartrecruiters } from './sources/smartrecruiters.js';

export const fontes = { ciee, gupy, greenhouse, smartrecruiters };
export const catalogFile = pathToFileURL(resolve('data/catalogo.json'));

export async function readCatalog() {
  try {
    return JSON.parse(await readFile(catalogFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export async function collect(loadPage, maxPages) {
  const jobs = new Map();
  for (let page = 0; page < maxPages; page++) {
    const { vagas, more } = await loadPage(page);
    for (const vaga of vagas) {
      if (vaga) jobs.set(vaga.id, vaga);
    }
    if (!more || page + 1 === maxPages) {
      return { verificadaEm: new Date().toISOString(), limitado: more, vagas: [...jobs.values()] };
    }
  }
  throw new Error('Limite de páginas inválido');
}

export async function refresh(previous, sources, maxPages) {
  const entries = await Promise.all(Object.entries(sources).map(async ([name, loadPage]) => {
    try {
      return [name, { ...await collect(loadPage, maxPages), status: 'ok' }];
    } catch (error) {
      console.error(`${name}: ${error.message}`);
      const saved = previous?.fontes[name];
      if (saved?.verificadaEm) return [name, { ...saved, status: 'desatualizada' }];
      return [name, { status: 'indisponível', verificadaEm: null, limitado: null, vagas: [] }];
    }
  }));
  return { fontes: Object.fromEntries(entries) };
}
