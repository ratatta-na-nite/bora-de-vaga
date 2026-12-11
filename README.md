# Bora de Vaga

Projeto de código aberto para ajudar estudantes a encontrar estágios em todo o Brasil. A busca proposta inclui vagas presenciais e híbridas na localidade escolhida e estágios remotos que aceitam pessoas daquela região, inclusive em empresas de outros estados. Cada resultado identifica a empresa e leva à candidatura oficial. A inclusão de vagas de emprego está prevista para uma etapa posterior.

## Rodar a busca

Com Node.js 24 e npm, execute na raiz do repositório:

```sh
npm run sync
npm run dev
```

Abra [a busca local](http://127.0.0.1:3000). A sincronização consulta fontes públicas, sem login ou curso do estudante. Ela grava o catálogo em `data/catalogo.json`. Repita `npm run sync` para atualizá-lo. A busca continua atendendo enquanto a atualização é preparada. Execute `npm test` para testar a coleta com dados fictícios.

| Fonte | Recorte inicial |
| --- | --- |
| [CIEE](https://portal.ciee.org.br/vitrine_brasil/) | Estágios publicados na Vitrine Brasil |
| [Gupy](https://portal.gupy.io/job-search/term=estagio) | Busca pública por “estágio”, com tipo confirmado, incluindo remotas com região não informada |
| [Greenhouse](https://job-boards.greenhouse.io/candidaturasdirecionadasxpinc) | Mural da XP, com identificação de estágio pelo título e localidade brasileira |
| [SmartRecruiters](https://jobs.smartrecruiters.com/BoschGroup) | Mural da Bosch, com busca por estágio e país Brasil |

A coleta padrão consulta até duas páginas de 50 anúncios por fonte paginada. O mural Greenhouse fornece uma listagem única. Para ampliar a janela, defina a variável `PAGINAS_POR_FONTE` antes de sincronizar. A API informa `limitado: true` quando restam páginas na consulta de origem. A saída de uma vaga dessa janela não comprova seu encerramento. Na Gupy, vagas remotas sem localidade aparecem com a indicação “Região não informada”. A cidade da empresa não comprova onde o candidato pode morar.

## API

`GET /api/vagas` consulta o último catálogo. Os parâmetros opcionais são `q` (palavras do título, empresa, localidade ou modalidade), `fonte` e `pagina` (a partir de 1). A resposta contém o total após os filtros, até 20 vagas por página e o estado de cada fonte. Cada vaga traz um ID com origem, campos disponíveis e a URL oficial. [Exemplo de busca local](http://127.0.0.1:3000/api/vagas?fonte=gupy&q=estagio)

Se uma coleta falhar, a sincronização reaproveita a última leitura bem-sucedida daquela fonte quando há um catálogo local anterior. Quando todas falham, o comando termina com erro e preserva o arquivo anterior.

## Vercel

A configuração usa `npm run build` para gerar o catálogo, publica a interface da pasta `public/` e inclui o JSON na função `api/vagas.js`. Cada novo build consulta as fontes novamente. Builds limpos começam sem catálogo anterior. A atualização entre deploys exigirá armazenamento persistente e uma coleta agendada. As condições de republicação dos portais seguem em avaliação. [Proposta de arquitetura](docs/arquitetura.md)

## Como contribuir agora

Para sugerir uma fonte, envie o link de uma página de carreiras com estágios, um exemplo de vaga e, se houver, a documentação da API ou do feed. Exemplos de anúncios encerrados também ajudam a decidir quando remover uma oportunidade da busca.

As skills do projeto orientam o trabalho com [fontes de vagas](.agents/skills/integrar-fonte-de-vagas/SKILL.md) e [fluxos de candidatura](.agents/skills/avaliar-candidatura/SKILL.md).

O código é distribuído sob a [licença MIT](LICENSE).
