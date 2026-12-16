import { sources } from '@bora/sources';
import { describeError } from '../errors.ts';
import { sync } from './sync.ts';

try {
  const catalog = await sync(sources, Number(process.env.PAGINAS_POR_FONTE ?? 2));
  for (const [source, detail] of Object.entries(catalog.fontes)) {
    console.log(`${source}: ${detail.vagas.length} vagas, ${detail.status}`);
  }
} catch (error) {
  console.error(describeError(error));
  process.exitCode = 1;
}
