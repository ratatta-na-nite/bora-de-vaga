import { z } from 'zod';

export const fontes = {
  ciee: 'CIEE',
  gupy: 'Gupy',
  greenhouse: 'Greenhouse',
  smartrecruiters: 'SmartRecruiters'
};

export type Fonte = keyof typeof fontes;
export const fonteSchema = z.enum(Object.keys(fontes) as Fonte[]);
export const externalIdSchema = z.union([z.int().nonnegative(), z.string().regex(/^[^:\s]+$/)]);
export const pageSize = 20;
const timestamp = z.iso.datetime({ offset: true });

export const vagaSchema = z
  .object({
    id: z.string().regex(/^[^:\s]+(?::[^:\s]+){1,2}$/),
    fonte: fonteSchema,
    tipo: z.literal('estagio'),
    titulo: z.string().regex(/\S/),
    empresa: z.string().nullable(),
    local: z.string().nullable(),
    uf: z
      .string()
      .regex(/^[A-Z]{2}$/)
      .nullable(),
    modalidade: z.enum(['presencial', 'híbrido', 'remoto']).nullable(),
    bolsa: z
      .object({
        valor: z.number().nonnegative(),
        periodicidade: z.string().nullable(),
        moeda: z.literal('BRL')
      })
      .nullable(),
    publicadaEm: timestamp.nullable(),
    url: z.url({ protocol: /^https$/ })
  })
  .refine((vaga) => vaga.id.startsWith(vaga.fonte + ':'), 'Origem inconsistente no ID');

export const estadoFonteSchema = z.union([
  z.object({
    status: z.enum(['ok', 'desatualizada']),
    verificadaEm: timestamp,
    limitado: z.boolean()
  }),
  z.object({
    status: z.literal('indisponível'),
    verificadaEm: z.null(),
    limitado: z.null()
  })
]);

const estados = z.partialRecord(fonteSchema, estadoFonteSchema);
export const erroSchema = z.object({ erro: z.string().min(1), fontes: estados.optional() });

export const resultadoSchema = z
  .object({
    pagina: z.int().positive(),
    paginas: z.int().nonnegative(),
    total: z.int().nonnegative(),
    fontes: estados,
    vagas: z.array(vagaSchema).max(pageSize)
  })
  .refine((result) => {
    const remaining = result.total - (result.pagina - 1) * pageSize;
    return (
      result.paginas === Math.ceil(result.total / pageSize) &&
      result.vagas.length === Math.max(0, Math.min(pageSize, remaining)) &&
      new Set(result.vagas.map((vaga) => vaga.id)).size === result.vagas.length &&
      Object.values(result.fontes).some((info) => info.status !== 'indisponível') &&
      result.vagas.every((vaga) => result.fontes[vaga.fonte]?.verificadaEm)
    );
  }, 'Resultado inconsistente');

export type Vaga = z.infer<typeof vagaSchema>;
export type EstadoFonte = z.infer<typeof estadoFonteSchema>;
export type ResultadoBusca = z.infer<typeof resultadoSchema>;
export type ErroBusca = z.infer<typeof erroSchema>;
