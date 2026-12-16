import { z } from 'zod';

export function describeError(error: unknown): string {
  if (error instanceof z.ZodError) {
    const path = error.issues[0]?.path.join('.') || 'resposta';
    return `Formato inválido em ${path}`;
  }
  if (error instanceof SyntaxError) return 'JSON inválido.';
  return error instanceof Error ? error.message : 'Erro inesperado.';
}
