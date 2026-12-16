# Arquitetura do Bora de Vaga

A busca lê um catálogo de estágios no Brasil. Somente a sincronização consulta os portais. Uma página lenta da Gupy, por exemplo, pode atrasar a próxima atualização sem atrasar quem já está pesquisando.

## Organização

A divisão entre aplicações e pacotes segue o [Followw](https://github.com/unb-mds/2026-2-Followw/tree/3cb6dc9b70cd7fccbc453c1be98bf20b238b04ab). O Bora de Vaga mantém um único ambiente Node.js 24 com workspaces npm. A API, a coleta, a interface e os testes usam TypeScript. Cada workspace estende `tsconfig.base.json`. O Node executa diretamente o código da API e dos scripts. O Vite compila a aplicação web.

| Diretório | Responsabilidade |
| --- | --- |
| [apps/web](../apps/web) | Página de busca, estado da URL, componentes e estilos. O Vite gera os arquivos estáticos. |
| [apps/api/src/vagas](../apps/api/src/vagas) | `route.ts` valida a requisição e define status e cache. `search.ts` filtra, ordena e pagina os dados em memória. |
| [apps/api/src/sync](../apps/api/src/sync) | Coleta por página, deduplicação por ID, recuperação de falhas e decisão de publicar o catálogo. |
| [apps/api/src/catalogo.ts](../apps/api/src/catalogo.ts) | Leitura do JSON e substituição do arquivo por uma gravação temporária no mesmo diretório. |
| [packages/core](../packages/core) | Tipos de vaga e de resposta, nomes das fontes, normalização e cliente de busca. Independe de componentes, DOM e disco. |
| [packages/sources](../packages/sources) | Acesso aos portais e tradução dos formatos de cada fonte para vagas do catálogo. |

### Consulta

A página usa [buscarVagas](../packages/core/src/queries/vagas.ts) para chamar `GET /api/vagas`. A função [api/vagas.ts](../api/vagas.ts) expõe o mesmo manipulador em desenvolvimento e na Vercel. A validação do filtro `fonte` e o seletor da página usam os mesmos identificadores de `@bora/core/contracts`. A rota pode consultar o arquivo sem carregar os adaptadores.

A ordenação por título e ID precede a paginação de 20 itens. A resposta mantém o estado de cada fonte selecionada. Um catálogo ausente ou todas as fontes selecionadas indisponíveis resultam em HTTP 503. Uma consulta válida sem correspondências resulta em HTTP 200 com zero vagas.

### Contratos e erros

Os [esquemas Zod](../packages/core/src/contracts.ts) definem os tipos e validam as vagas, o estado das fontes e os resultados. A API valida o JSON do catálogo ao ler e ao gravar. Uma leitura inválida produz HTTP 503 e impede que a sincronização sobrescreva o arquivo. A rota valida a resposta antes de permitir cache.

O [cliente HTTP](../packages/core/src/queries/client.ts) verifica a resposta e converte falhas em `ApiError`. Preserva o status HTTP, usa `0` para falha de conexão e trata HTML ou JSON inesperado sem expor o conteúdo ao usuário. A página cancela a consulta anterior a cada troca de filtros.

### Atualização

O comando `npm run sync` adquire um bloqueio em `data/catalogo.json.lock/` antes de ler o catálogo. Uma segunda execução no mesmo caminho é recusada antes de acessar os portais. A rotina renova o bloqueio a cada 10 segundos e o libera ao terminar, inclusive em caso de erro. Após 60 segundos sem renovação, outra execução pode recuperar um bloqueio abandonado. Esse mecanismo vale para processos que compartilham o mesmo sistema de arquivos.

A sincronização lê o arquivo anterior e consulta as fontes em paralelo. Dentro de cada fonte, as páginas são sequenciais. Se uma página falhar, a sincronização descarta os resultados parciais daquela fonte e recupera a leitura anterior com a data original. Sem histórico, a fonte fica indisponível. Se todas falharem, o arquivo anterior fica intacto.

Cada adaptador valida a estrutura bruta e a paginação antes de filtrar os anúncios. Uma resposta incompatível aciona a mesma recuperação de uma falha de rede. Uma lista vazia válida ou uma página válida sem estágios elegíveis pode substituir os registros anteriores.

O catálogo representa a janela consultada. Quando há mais páginas, `limitado` vale `true`. Sair dessa janela pode tirar a vaga da busca atual mesmo que o anúncio continue aberto. A confirmação de encerramentos exigirá histórico persistente.

### Adicionar uma fonte

1. Registre o identificador e o nome em [core/src/contracts.ts](../packages/core/src/contracts.ts).
2. Implemente um adaptador em `packages/sources/src/` que receba o índice de página a partir de zero e retorne `{ vagas, more }`. Valide os campos externos com Zod antes de filtrar. Use `job` para construir o ID e validar a URL de candidatura.
3. Inclua o adaptador no [registro de fontes](../packages/sources/src/index.ts). A checagem de tipos exige um adaptador para cada identificador.
4. Teste o formato do portal com respostas fictícias em `packages/sources/tests/` e execute `npm run check`. Consulte o [guia de integração](../.agents/skills/integrar-fonte-de-vagas/SKILL.md).

## Evolução proposta

A adoção de React e shadcn/ui pode ficar em `apps/web`, com componentes de interface em `src/components/ui` e estilos em `src/styles.css`. O cliente de busca e os tipos podem ser usados pela nova tela. A interface atual usa o DOM diretamente.

Para guardar o catálogo entre deploys, a proposta é avaliar PostgreSQL e agendar a sincronização. O acesso ao disco está concentrado em `catalogo.ts`. Se o volume justificar paginação no banco, os testes de busca definem os filtros e a ordem que a consulta deverá preservar.

## Cobertura das fontes

O CIEE é a primeira fonte em avaliação. Em 11 de dezembro de 2026, consultamos um estágio da Vitrine Brasil e recuperamos seus dados pelo código, sem login e sem informar curso. A possibilidade de republicação e a identificação de vagas encerradas continuam em aberto. [Verificação da vitrine do CIEE](ciee.md)

Os adaptadores de Greenhouse e SmartRecruiters consultam murais de empresas escolhidas. Para aumentar a cobertura dessas plataformas, acrescentar murais com estágios no Brasil e preservar seu identificador na chave da vaga. A vitrine do CIEE e a busca da Gupy usam as interfaces de leitura dos próprios portais, cujo formato pode mudar. [Greenhouse Job Board API](https://docs.greenhouse.io/job-board.html) · [SmartRecruiters Posting API](https://developers.smartrecruiters.com/docs/posting-api)

## Dados previstos para o catálogo persistente

- **Identidade** — plataforma, identificador do mural e ID da vaga na origem. A combinação é única e permite repetir uma importação sem duplicar resultados.
- **Busca** — título, empresa, modalidade, local de trabalho presencial e tipo de oportunidade. Para vagas remotas, guardar também a abrangência informada no anúncio, como “todo o Brasil” ou uma lista de UFs aceitas. O catálogo inicial publica estágios. Um tipo separado permite incluir empregos depois.
- **Candidatura** — URL oficial da vaga e modo de candidatura. O primeiro fluxo usa um link externo.
- **Atualidade** — data de publicação quando fornecida, última observação na fonte e estado da vaga. Exibir “verificada em” com a data observada, preservando o significado da data de publicação.

Cada coleta atualiza as vagas já conhecidas pela chave de origem. Um encerramento explícito retira a vaga da busca. Se a fonte oferecer uma listagem completa, a ausência de uma vaga só indica encerramento depois de concluir todas as páginas daquele mural com sucesso. Falhas e respostas parciais preservam o último catálogo válido. Uma vaga que reaparece pode voltar a ficar ativa.

## Proposta de filtros de localização

Para estágios presenciais e híbridos, comparar a cidade ou UF escolhida com o local de comparecimento. Para estágios remotos, usar os locais de residência aceitos pela empresa. Se o anúncio disser apenas “home office”, exibir **Remoto · região não informada** na busca geral e no filtro de modalidade. Uma correspondência por residência exige abrangência confirmada pela fonte.

Por exemplo, ao buscar oportunidades para Recife (PE), a pessoa encontra um estágio presencial em Recife e um estágio remoto de uma empresa paulista que aceita residentes de todo o Brasil. Uma vaga remota restrita a residentes de São Paulo fica fora desse resultado.

## Onde acontece a candidatura

No piloto, o título da vaga abre o anúncio oficial. Assim, já dá para validar a descoberta de estágios sem receber currículos.

Para oferecer um formulário próprio, escolher uma empresa parceira e confirmar o mecanismo de envio e o significado da resposta. O Greenhouse exige uma chave da empresa para submeter candidaturas. O fluxo documentado pela Gupy permite convidar uma pessoa para o processo, o que exige uma mensagem de confirmação adequada a esse resultado. [Envio ao Greenhouse](https://docs.greenhouse.io/job-board.html#submit-an-application) · [Captação externa na Gupy](https://developers.gupy.io/docs/fluxo-de-capta%C3%A7%C3%A3o-de-pessoas-candidatas-em-plataformas-externas)

Nesse segundo momento, definir quais campos o empregador pede, quem recebe os dados, por quanto tempo serão guardados e como atender a uma exclusão. As credenciais ficam no servidor. O site só confirma a inscrição quando o sistema da empresa confirma o recebimento como candidatura.

## Decisões para o piloto

1. **CIEE.** Confirmar as condições de uso dos anúncios do CIEE e verificar como a vitrine representa vagas encerradas e eventuais restrições de residência.
2. **Critério de entrega.** Uma pessoa encontra um estágio elegível em outro estado pela busca de vagas remotas e chega à inscrição oficial. Duas coletas seguidas produzem um único resultado para a vaga, uma falha preserva o catálogo e um encerramento confirmado remove o resultado.
