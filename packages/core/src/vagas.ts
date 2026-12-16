import { externalIdSchema, vagaSchema, type Fonte, type Vaga } from './contracts.ts';

export function fold(value: unknown) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

type Campos = Pick<Vaga, 'titulo' | 'url'> & Partial<Omit<Vaga, 'id' | 'fonte' | 'tipo'>>;

export function job(
  source: Fonte,
  board: string | null,
  id: string | number,
  fields: Campos
): Vaga {
  return vagaSchema.parse({
    id: [source, board, externalIdSchema.parse(id)].filter((value) => value !== null).join(':'),
    fonte: source,
    tipo: 'estagio',
    empresa: null,
    local: null,
    uf: null,
    modalidade: null,
    bolsa: null,
    publicadaEm: null,
    ...fields
  });
}
