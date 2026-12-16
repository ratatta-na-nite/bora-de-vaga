import type { Fonte, Vaga } from '@bora/core/contracts';
import { ciee } from './ciee.ts';
import { gupy } from './gupy.ts';
import { greenhouse } from './greenhouse.ts';
import { smartrecruiters } from './smartrecruiters.ts';

export type LoadPage = (page: number) => Promise<{ vagas: Vaga[]; more: boolean }>;
export const sources = { ciee, gupy, greenhouse, smartrecruiters } satisfies Record<
  Fonte,
  LoadPage
>;
