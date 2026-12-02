# Documento de projeto

## Identificação

**PetCare** é um Projeto Integrador de ADS da PUC Goiás (2026/2). Seu público-alvo é a equipe de recepção e veterinários de pet shops e clínicas de porte pequeno ou médio.

## Objetivo e alcance

A aplicação reúne cadastro de tutores, animais e profissionais, agenda e histórico de atendimentos. A Recepção administra os cadastros e agenda. O Veterinário visualiza sua agenda e documenta o atendimento. O app guarda alterações offline e as envia quando a conexão volta.

A entrega contempla app móvel, API REST, banco local para desenvolvimento, configuração PostgreSQL para publicação e roteiro de validação. A instalação em aparelhos e a usabilidade são avaliadas conforme o [roteiro de testes](roteiro-testes.md).

## Decisões técnicas

- Camada de apresentação em Expo e React Native. O SQLite mantém cópias e alterações pendentes por conta.
- API Express com serviços de domínio, Prisma, Zod, autenticação JWT e autorização no servidor.
- Fotos de pet pela câmera ou galeria, com JPEG reduzido para funcionamento offline e sincronização.
- SQLite na API local e migrações independentes para PostgreSQL na publicação.
- Consulta de CEP pelo ViaCEP, com campos disponíveis para preenchimento manual.

## Materiais

- [Backlog priorizado](backlog.csv)
- [Especificação técnica](especificacao-tecnica.md)
- [Diagrama de arquitetura](diagramas/diagrama-arquitetura.png)
- [Modelo entidade-relacionamento](diagramas/diagrama-er.png)
- [Relatório técnico](relatorio-tecnico.md)
- [Protótipo navegável](https://rating-poppy-06170524.figma.site/)
