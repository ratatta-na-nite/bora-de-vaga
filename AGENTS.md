# Bora de Vaga

Mantenha as alterações locais e sem commit para revisão. Não faça push nem deploy sem pedido explícito.

## Organização

- Trabalhe na raiz com Node.js 24 e npm. O lockfile é compartilhado pelos workspaces. Use TypeScript e extensões `.ts` em imports relativos.
- Em `apps/web`, mantenha os componentes e o estado da página. Use o cliente de `@bora/core/queries/vagas` para a busca.
- Em `apps/api`, separe HTTP, busca e sincronização. O arquivo `api/vagas.ts` é a entrada da Vercel.
- Mantenha os contratos Zod e as regras portáveis em `packages/core`. Derive os tipos dos esquemas. Valide os dados de cada portal em `packages/sources` antes de filtrar vagas. Apenas a sincronização importa os coletores.
- Escreva os testes em português no diretório `tests/` do respectivo workspace. Use dados fictícios e arquivos temporários.

## Verificação

Execute `npm ci` na instalação inicial. Use `npm run check` para verificar formatação, lint, tipos, testes e build da web. Os comandos `npm run sync` e `npm run build` consultam portais externos e substituem o catálogo local quando há sucesso.

Consulte [a arquitetura](docs/arquitetura.md) para o fluxo da busca e da atualização.
