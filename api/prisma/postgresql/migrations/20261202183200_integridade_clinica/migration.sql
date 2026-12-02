-- A exclusão lógica libera o CPF/CRMV para um novo cadastro.
CREATE UNIQUE INDEX "Tutor_cpf_ativo_key" ON "Tutor"("cpf") WHERE "excluidoEm" IS NULL;
CREATE UNIQUE INDEX "Veterinario_crmv_ativo_key" ON "Veterinario"("crmv") WHERE "excluidoEm" IS NULL;
