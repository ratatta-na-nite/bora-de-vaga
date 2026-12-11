# Proposta de arquitetura

**Cobertura definida para o piloto:** estágios em todo o Brasil. A pessoa pode começar pela busca nacional e depois filtrar por palavra-chave, cidade, UF ou modalidade. A arquitetura e a escolha da primeira fonte seguem em discussão.

## Implementação inicial

A busca atual usa uma função Node.js em `api/vagas.js` e uma página em `public/`. O comando `npm run sync` consulta CIEE, Gupy, Greenhouse (XP) e SmartRecruiters (Bosch). Cada adaptador em `src/sources/` interpreta os campos e a paginação de sua origem. A coleta substitui o arquivo do catálogo ao terminar. Cada anúncio mantém o endereço oficial e a data da consulta fica registrada por fonte. [Como rodar e consultar a API](../README.md)

## Evolução proposta

Proponho uma aplicação Next.js com TypeScript na Vercel e um banco PostgreSQL para guardar o catálogo entre coletas. Um único projeto permite compartilhar o modelo de vaga entre a busca e a importação. A busca lê o banco, de modo que a lentidão de um portal afete a próxima atualização, sem atrasar cada visita ao site. A Vercel oferece suporte direto ao Next.js. [Next.js na Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)

| Pasta prevista | Responsabilidade |
| --- | --- |
| `src/app/` | Busca, filtros e página individual com endereço compartilhável |
| `src/domain/vagas/` | Campos comuns, classificação da oportunidade e critérios de publicação |
| `src/sources/` | Um adaptador por plataforma para ler e normalizar seus anúncios |
| `src/ingestion/` | Percorrer as páginas de uma fonte e reconciliar a coleta com o catálogo |
| `src/db/` | Migrações, gravação das vagas e consultas da busca |

Começar com uma execução manual para observar o volume e conferir os resultados. Depois, agendar a mesma rotina diariamente, com um limite por mural de empresa. A hospedagem do banco e o mecanismo de agendamento ficam para a implementação. Se a coleta exceder o tempo de uma função, dividir o trabalho por mural ou página e registrar o progresso.

## Escolha da primeira fonte

O CIEE é a primeira fonte em avaliação. Em 11 de dezembro de 2026, consultamos um estágio da Vitrine Brasil e recuperamos seus dados pelo código, sem login e sem informar curso. A possibilidade de republicação e a identificação de vagas encerradas continuam em aberto. [Verificação da vitrine do CIEE](ciee.md)

Os adaptadores de Greenhouse e SmartRecruiters consultam murais de empresas escolhidas. Para aumentar a cobertura dessas plataformas, acrescentar murais com estágios no Brasil e preservar seu identificador na chave da vaga. A vitrine do CIEE e a busca da Gupy usam as interfaces de leitura dos próprios portais, cujo formato pode mudar. [Greenhouse Job Board API](https://docs.greenhouse.io/job-board.html) · [SmartRecruiters Posting API](https://developers.smartrecruiters.com/docs/posting-api)

## O que guardar

- **Identidade** — plataforma, identificador do mural e ID da vaga na origem. A combinação é única e permite repetir uma importação sem duplicar resultados.
- **Busca** — título, empresa, modalidade, local de trabalho presencial e tipo de oportunidade. Para vagas remotas, guardar também a abrangência informada no anúncio, como “todo o Brasil” ou uma lista de UFs aceitas. O catálogo inicial publica estágios. Um tipo separado permite incluir empregos depois.
- **Candidatura** — URL oficial da vaga e modo de candidatura. O primeiro fluxo usa um link externo.
- **Atualidade** — data de publicação quando fornecida, última observação na fonte e estado da vaga. Exibir “verificada em” com a data observada, preservando o significado da data de publicação.

Cada coleta atualiza as vagas já conhecidas pela chave de origem. Um encerramento explícito retira a vaga da busca. Se a fonte oferecer uma listagem completa, a ausência de uma vaga só indica encerramento depois de concluir todas as páginas daquele mural com sucesso. Falhas e respostas parciais preservam o último catálogo válido. Uma vaga que reaparece pode voltar a ficar ativa.

## Como a localização entra na busca

Para estágios presenciais e híbridos, comparar a cidade ou UF escolhida com o local de comparecimento. Para estágios remotos, usar os locais de residência aceitos pela empresa. Se o anúncio disser apenas “home office”, exibir **Remoto · região não informada** na busca geral e no filtro de modalidade. Uma correspondência por residência exige abrangência confirmada pela fonte.

Por exemplo, ao buscar oportunidades para Recife (PE), a pessoa encontra um estágio presencial em Recife e um estágio remoto de uma empresa paulista que aceita residentes de todo o Brasil. Uma vaga remota restrita a residentes de São Paulo fica fora desse resultado.

## Onde acontece a candidatura

No piloto, o botão **Candidatar-se no site da empresa** abre o anúncio oficial. Assim, já dá para validar a descoberta de estágios sem receber currículos.

Para oferecer um formulário próprio, escolher uma empresa parceira e confirmar o mecanismo de envio e o significado da resposta. O Greenhouse exige uma chave da empresa para submeter candidaturas. O fluxo documentado pela Gupy permite convidar uma pessoa para o processo, o que exige uma mensagem de confirmação adequada a esse resultado. [Envio ao Greenhouse](https://docs.greenhouse.io/job-board.html#submit-an-application) · [Captação externa na Gupy](https://developers.gupy.io/docs/fluxo-de-capta%C3%A7%C3%A3o-de-pessoas-candidatas-em-plataformas-externas)

Nesse segundo momento, definir quais campos o empregador pede, quem recebe os dados, por quanto tempo serão guardados e como atender a uma exclusão. As credenciais ficam no servidor. O site só confirma a inscrição quando o sistema da empresa confirma o recebimento como candidatura.

## Decisões para o piloto

1. **Primeira fonte.** Confirmar as condições de uso dos anúncios do CIEE e verificar como a vitrine representa vagas encerradas e eventuais restrições de residência.
2. **Critério de entrega.** Uma pessoa encontra um estágio elegível em outro estado pela busca de vagas remotas e chega à inscrição oficial. Duas coletas seguidas produzem um único resultado para a vaga, uma falha preserva o catálogo e um encerramento confirmado remove o resultado.
