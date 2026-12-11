---
name: integrar-fonte-de-vagas
description: Avaliar e integrar uma fonte de estágios ou empregos ao catálogo do Bora de Vaga, incluindo classificação, identidade e encerramento de anúncios.
---

# Integrar uma fonte de vagas

Identifique a unidade da coleta. Uma plataforma pode publicar vários murais de empresas com IDs de vaga que só fazem sentido dentro de cada mural. Registre o endereço do mural, a documentação da interface e as condições para reutilizar os campos escolhidos.

Use uma vaga real para mapear o título, a empresa, o tipo de oportunidade, a localização e o link oficial. Prefira o tipo estruturado fornecido pela origem. Quando só houver texto, verifique exemplos ambíguos como “programa de trainee” e “analista internacional” antes de definir uma regra para identificar estágios. Preserve campos desconhecidos como ausentes.

Use uma chave estável de plataforma, mural e vaga. Distinga publicação, atualização na origem e última observação pelo coletor. Confirme se a listagem cobre todas as vagas antes de interpretar uma ausência como encerramento.

Ao implementar, exercite a importação repetida, a falha em uma página intermediária e o encerramento real. Confira que a busca continua exibindo o último catálogo válido após a falha e que uma vaga encerrada sai dos resultados.
