# PetCare

Aplicativo móvel de gestão para pet shops e clínicas veterinárias de pequeno e médio porte. Projeto Integrador de ADS, PUC Goiás, 2026/2.

[Protótipo no Figma](https://rating-poppy-06170524.figma.site/) · [Documento de projeto](docs/documento-projeto.md) · [Backlog](docs/backlog.csv)

## Funcionalidades

- A Recepção gerencia tutores, pets, fotos e veterinários, cria contas da equipe e agenda ou cancela consultas.
- O Veterinário consulta tutores e pets, acompanha sua agenda e registra diagnóstico e tratamento. O histórico fica disponível no cadastro do pet.
- As alterações de atendimento e cadastro ficam no SQLite quando a conexão cai. O app sinaliza pendências e indica os conflitos que precisam de correção.
- O início mostra indicadores, próximas consultas e, para a Recepção, pets recentes e consultas do dia por status.

## Arquitetura

| Camada | Pasta | Tecnologia |
|---|---|---|
| aplicativo | [`mobile/`](mobile/) | React Native, Expo SDK 57, TypeScript, SQLite e SecureStore |
| API | [`api/`](api/) | Express, Prisma, Zod e JWT |
| bancos | [`api/prisma/`](api/prisma/) | SQLite em desenvolvimento e PostgreSQL em produção |
| publicação | [`deploy/`](deploy/) | Docker Compose e Caddy com HTTPS |

Veja a [especificação técnica](docs/especificacao-tecnica.md) para as regras, rotas e detalhes de sincronização.

## Como rodar

Use Node.js 24, npm e Expo Go compatível com o SDK 57 ou uma compilação instalada do app. Para teste por rede local, conecte o celular e o computador à mesma rede.

1. Em `api/`, instale as dependências, copie `.env.example` para `.env` em uma instalação nova e defina um `JWT_SECRET` aleatório. Execute:

   ```bash
   npm ci
   npx prisma generate
   npm run db:deploy
   npm run db:seed
   npm run dev
   ```

2. Em `mobile/`, copie `.env.example` para `.env` em uma instalação nova. Em `EXPO_PUBLIC_API_URL`, use a URL **Na rede local** informada pela API, incluindo `/api`. Execute:

   ```bash
   npm ci
   npm start
   ```

3. Abra o app e entre com uma conta de demonstração. Para verificar a conexão antes do login, abra a URL da API com `/health` no navegador do celular.

### Contas de demonstração local

| Perfil | E-mail | Senha inicial |
|---|---|---|
| Recepção | recepcao@petcare.com | valor de `SEED_SENHA_PADRAO`, por padrão `petcare123` |
| Veterinário | veterinario@petcare.com | valor de `SEED_SENHA_PADRAO`, por padrão `petcare123` |

## Qualidade e entrega

- [API e PostgreSQL](api/README.md)
- [App e builds Android/iOS](mobile/README.md)
- [Roteiro funcional, ensaio e usabilidade](docs/roteiro-testes.md)
- [Relatório técnico e evidências de validação](docs/relatorio-tecnico.md)

## Fluxo de trabalho da equipe

A branch de trabalho desta entrega é `main`. Ela está protegida no GitHub. Confirme as regras do repositório antes de publicar alterações. Use mensagens de commit no formato `tipo: descrição`. Commits e pushes da implementação requerem autorização. Mantenha segredos em arquivos locais ignorados ou nas variáveis do ambiente de publicação.
