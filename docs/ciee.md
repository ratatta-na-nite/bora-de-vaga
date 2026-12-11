# Consulta pública de um estágio no CIEE

Em 11 de dezembro de 2026, consultamos a Vitrine Brasil sem login, cookies de sessão, dados de estudante ou filtro de curso. O portal recebe os dados em JSON. A listagem e a consulta individual pelo código retornaram HTTP 200 e o mesmo identificador. [Vitrine de Vagas Brasil](https://portal.ciee.org.br/vitrine_brasil/)

## Como repetir a consulta

1. Abra a listagem com `tipoVaga=ESTAGIO` e `size=1`. Copie o campo `codigoVaga` do primeiro item de `content`. [Consultar um estágio](https://api.ciee.org.br/vagas/vitrine-vaga/publicadas?page=0&size=1&sort=codigoVaga,desc&tipoVaga=ESTAGIO)
2. Use esse código no parâmetro `codigoVaga` da consulta individual. Confira se o item retornado traz o código solicitado. O exemplo abaixo registra o resultado observado naquela data. [Consulta por código](https://api.ciee.org.br/vagas/vitrine-vaga/publicadas?size=1&codigoVaga=6326085)
3. Para encaminhar o visitante, use o endereço da vitrine com o mesmo parâmetro. O HTML respondeu com HTTP 200 e o código da página usa esse parâmetro para abrir os detalhes. [Anúncio no CIEE](https://portal.ciee.org.br/vitrine_brasil/?codigoVaga=6326085)

| Campo | Valor observado |
| --- | --- |
| Código e tipo | 6326085 · Estágio |
| Empresa | MM ALIMENTOS |
| Área informada | Ensino Médio |
| Local | Planalto, Arapiraca (AL) |
| Bolsa | R$ 700,00 por mês |
| Horário | A combinar |

A resposta também contém campos para atividades, benefícios e requisitos. Convém preservar valores ausentes. Em particular, o endereço dessa vaga não determina a modalidade de trabalho. O visitante pode consultar a oportunidade sem declarar o próprio curso. Os requisitos publicados pela empresa continuam fazendo parte do anúncio.

## Alcance do teste

A consulta comprova acesso a um anúncio da vitrine pública. A cobertura do catálogo, o comportamento após o encerramento e a estabilidade da interface para uso contínuo ainda precisam de verificação.

O link “Termos de uso” da vitrine direcionou à política de privacidade. Nas páginas consultadas, não encontramos condições explícitas de republicação dos anúncios por terceiros. Esse ponto segue aberto para uma integração pública. [Política indicada pela vitrine](https://portal.ciee.org.br/politica-de-privacidade/)
