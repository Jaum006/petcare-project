# Roteiro de testes PetCare

## Preparação

Use uma base de avaliação com os dados fictícios do seed. Registre o hash ou versão do build, dispositivo e sistema, horário, ambiente da API, perfil, resultado observado e evidência. Use duas instalações para testar sincronização. Os horários abaixo são do fuso de Goiânia.

## Validação funcional

| ID | Cenário | Procedimento | Resultado esperado |
|---|---|---|---|
| F01 | Login e logout | Entre em ambos os perfis, use uma senha incorreta, restaure a sessão e saia | Acesso correto por perfil, erro legível e login exigido após sair |
| F02 | Funcionários | Tente o cadastro sem sessão e como Veterinário. Pela Recepção crie a conta de um profissional ativo e confira o CRMV | Apenas a Recepção cria contas. Vínculo incorreto ou duplicado é recusado |
| F03 | Cadastro de tutor | Crie, busque por nome/CPF/e-mail, ordene e edite. Use CPF inválido e repetido | Busca e ordenação corretas. CPF inválido e duplicado são recusados |
| F04 | ViaCEP | Use um CEP existente, um inexistente e simule serviço indisponível | Preenchimento automático quando disponível. Edição manual permanece acessível |
| F05 | Pets vinculados | Abra um tutor com pets e tente excluí-lo da API. Em outro aparelho, vincule um pet antes de sincronizar uma exclusão offline | Lista local exibe os pets. A API bloqueia e o tutor reaparece quando a exclusão é recusada |
| F06 | Cadastro de pet | Insira pet com tutor ativo, faça busca e filtre por espécie. Teste tutor apagado, nascimento futuro, peso zero e perfil Veterinário | Regras de validação aplicadas e nenhuma alteração pelo Veterinário |
| F07 | Foto nativa | Tire, troque e remova foto. Repita pela galeria e cancele a seleção. Negue acesso à câmera e teste a galeria | Prévia correta, cancelamento preserva foto anterior e app orienta ao negar autorização |
| F08 | Foto em dois aparelhos | Em modo avião, salve pet com foto, feche o app, reabra, volte à rede e sincronize a segunda instalação | A foto persiste no primeiro aparelho e é exibida no segundo após sincronizar |
| F09 | Veterinário | Cadastre, edite, desative e exclua um profissional. Tente CRMV duplicado e confira a agenda após vincular uma conta existente | CRMV único, profissional inativo fora das opções e histórico preservado |
| F10 | Agenda | Marque início às 08h e término às 18h. Tente domingo, horário passado, sobreposição, 07h59 e término após 18h | Expediente aceito nos limites válidos. Datas e horários inválidos são recusados |
| F11 | Concorrência | Em dois aparelhos, reserve o mesmo intervalo para um veterinário usando pets diferentes. Reenvie a requisição que foi confirmada | Uma confirmação e uma recusa. O reenvio não duplica a consulta |
| F12 | Filtros e cancelamento | Filtre por status, veterinário e período. Tente cancelar sem motivo. Cancele informando motivo e reserve o horário liberado | Filtros corretos, motivo obrigatório e horário volta a ficar livre |
| F13 | Atendimento | Entre como responsável e registre diagnóstico e tratamento. Tente com o outro veterinário e transmita uma transição depois de encerrar | Apenas o responsável registra. Estado final preservado e histórico atualizado |
| F14 | Fila offline | Em modo avião crie tutor, veterinário, pet e consulta. Restabeleça a rede, interrompa a resposta de uma operação e repita | Ordem dos vínculos respeitada, dados preservados e confirmação sem duplicatas |
| F15 | Recuperação de conflito | Crie agendamento offline e ocupe o horário em outro aparelho. Volte à rede, abra a consulta recusada e informe outro horário | Motivo da recusa visível e restante do formulário preservado |
| F16 | Troca de conta | Crie uma pendência, saia, entre com outra conta e volte à primeira. Verifique também o vencimento da sessão durante o envio | Pendência continua vinculada à conta original e volta a ser enviada após autenticação |
| F17 | Início e tema | Compare contagens, consulta próxima e pets recentes com os registros, inclusive após a virada do dia e offline. Mude o tema do aparelho | Valores atualizados para o fuso da clínica, navegação funcional e aplicação do tema |
| F18 | Acessibilidade | Percorra login, cadastros e agenda com TalkBack, fonte ampliada e temas claro e escuro | Rótulos, ordem de foco, mensagens, contraste e controles legíveis |
| F19 | APK e API publicada | Instale o APK, atualize uma instalação anterior e repita login, câmera, modo avião e reconexão. Acesse a API HTTPS pela rede móvel | Instalação e atualização preservam dados. API acessível e sincronização funcional |

Classifique cada caso como `A executar`, `Aprovado`, `Reprovado` ou `Bloqueado`. Registre os passos de reprodução de cada defeito e sua severidade como bloqueador, crítico, maior ou menor. A aprovação da entrega exige regressão após correções e nenhum defeito bloqueador ou crítico aberto.

## Usabilidade

Conduza sessões com pelo menos cinco pessoas do público-alvo. Use dados fictícios e registre os participantes por código, evitando dados pessoais no relatório. Peça que cada pessoa conclua tarefas do próprio perfil sem instruções de navegação. Registre conclusão, tempo aproximado, dúvidas, erros e comentários.

- Recepção: localizar um tutor, cadastrar pet com foto, agendar e cancelar.
- Veterinário: localizar a consulta do dia, registrar atendimento e abrir o histórico.
- Ambos: identificar o aviso offline e explicar quando a alteração sincroniza.

## Ensaio de apresentação

1. Entre como Recepção e mostre o painel.
2. Cadastre um tutor e um pet com foto. Mostre os animais no detalhe do tutor.
3. Agende com o veterinário vinculado a uma conta de demonstração.
4. Troque para Veterinário, abra a consulta e registre o atendimento.
5. Abra o histórico do pet. Volte à Recepção e faça uma alteração offline para mostrar a fila e a reconexão.
6. Reserve as capturas para a versão validada no aparelho.
