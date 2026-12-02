# PetCare API

API REST do PetCare, organizada em rotas, controladores, serviços e modelos. O contrato completo e as regras estão na [especificação técnica](../docs/especificacao-tecnica.md).

## Desenvolvimento

Na pasta `api/`, copie `.env.example` para `.env`, mantendo o SQLite, e configure um segredo JWT aleatório. O comando `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"` gera um valor para o arquivo local.

```bash
npm ci
npx prisma generate
npm run db:deploy
npm run db:seed
npm run dev
```

A API escuta na porta `3333`. `GET /api/health` verifica a API e o banco. O seed de desenvolvimento acrescenta dados fictícios e contas de Recepção e Veterinário quando ausentes. Em bancos novos, a senha das contas de teste vem de `SEED_SENHA_PADRAO`.

## Scripts

| Comando | Função |
|---|---|
| `npm run dev` | Inicia a API com recarga automática |
| `npm run build` / `npm start` | Compila e inicia a API compilada |
| `npm run typecheck` | Verifica o TypeScript |
| `npm test` | Executa testes unitários e HTTP com SQLite descartável |
| `npm run db:deploy` | Aplica migrações SQLite versionadas |
| `npm run db:migrate` | Cria migrações SQLite durante o desenvolvimento |
| `npm run db:seed` | Carrega dados de demonstração em desenvolvimento |
| `npm run db:reset` | Apaga e recria o SQLite local |
| `npm run db:deploy:postgres` | Aplica migrações PostgreSQL versionadas |
| `npm run db:bootstrap` | Cria a primeira conta de Recepção com as variáveis `BOOTSTRAP_*` |

## Publicação com PostgreSQL e HTTPS

Os schemas Prisma têm históricos de migração próprios. Ao alterar o modelo, mantenha ambos equivalentes e valide as migrações nos dois bancos. O Dockerfile gera o cliente PostgreSQL. O fluxo de publicação está em [deploy/README.md](../deploy/README.md).

Em ambiente publicado, use uma chave JWT aleatória, configure origens web permitidas em `CORS_ORIGINS` quando houver um cliente web e ajuste `TRUST_PROXY_HOPS` à topologia do servidor. Na configuração fornecida há um proxy Caddy à frente da API.

O cadastro de contas exige autenticação de Recepção. Para criar um login veterinário, o cadastro profissional deve estar ativo e o CRMV informado precisa corresponder ao registro. Os logs de requisição registram método, caminho, status e duração.
