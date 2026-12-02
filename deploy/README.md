# Publicação do PetCare

A pilha inicia PostgreSQL, aplica as migrações, inicia a API e termina TLS no Caddy. O banco fica dentro da rede Docker. Use um host Linux com Docker Compose, domínio apontado para o host e portas 80 e 443 acessíveis.

1. Em `deploy/`, copie `.env.example` para `.env.local`. Defina `POSTGRES_PASSWORD`, os mesmos dados em `DATABASE_URL`, `JWT_SECRET` aleatório e `PETCARE_DOMINIO`.
2. Inicie a pilha.

   ```bash
   docker compose --env-file .env.local up -d --build
   docker compose --env-file .env.local ps
   ```

3. Crie a primeira conta de Recepção em uma execução única. Defina `BOOTSTRAP_NOME`, `BOOTSTRAP_EMAIL` e `BOOTSTRAP_SENHA` no terminal antes de executar:

   ```bash
   docker compose --env-file .env.local run --rm \
     -e BOOTSTRAP_NOME -e BOOTSTRAP_EMAIL -e BOOTSTRAP_SENHA api npm run db:bootstrap
   ```

4. Confirme `https://SEU_DOMINIO/api/health` de outra rede, teste o login com a conta provisionada e use `https://SEU_DOMINIO/api` no ambiente do build mobile.

Para atualizar, faça um backup do banco com `pg_dump` antes do deploy e reaplique o comando `up -d --build`. Preserve o volume do PostgreSQL. Use uma instância de demonstração separada caso precise de dados fictícios.
