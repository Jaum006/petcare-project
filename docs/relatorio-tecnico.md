# Relatório técnico PetCare

## Entrega

Projeto Integrador de ADS da PUC Goiás, 2026/2. A implementação mantém o desenho MVC e os dois perfis. O app reúne tutores e pets com foto, profissionais, agenda, atendimento, histórico e painel inicial. A integração ViaCEP permanece disponível no cadastro de tutores.

## Implementação

| Área | Resultado |
|---|---|
| Cadastros | Busca e ordenação de tutores e pets, consulta de vínculos, câmera/galeria, CRMV único e criação controlada de contas |
| Agenda | Agenda por perfil, filtros, bloqueio de conflito em transação, cancelamento com motivo, registro de diagnóstico e tratamento |
| Histórico | Atendimentos associados ao pet e preservados pela exclusão lógica |
| Offline | SQLite por conta, migrações, operações pendentes com revisão, sincronização na ordem das dependências e recuperação de agendamento recusado |
| Acessibilidade | Rótulos nos campos e ações, mensagens de retorno, contraste de texto, controles com área de toque e tema do sistema |
| Distribuição | Configuração de APK, migrações PostgreSQL, imagem Docker, proxy HTTPS e verificação automatizada |

## Evidências

| Verificação | Método |
|---|---|
| API | 17 testes aprovados, incluindo a integração HTTP com SQLite real |
| Aplicativo | 6 testes aprovados de migração e sincronização, TypeScript e ESLint sem erros, 21 verificações do Expo Doctor aprovadas e bundles Android e iOS gerados |
| Ambiente local | Contas de demonstração, migrações SQLite, API em modo desenvolvimento |
| PostgreSQL | 6 testes de integração aprovados em banco descartável. A pilha Docker aplicou as migrações, manteve os dados após reiniciar o banco e autenticou uma conta provisionada por HTTPS via Caddy |
| Dependências | Auditoria dos locks da API e do app sem vulnerabilidades apontadas |
| Repositório | Branch `main` protegida e fluxo documentado |
| APK de avaliação | Build local arm64 e x86_64, com assinatura de desenvolvimento verificada pelo `apksigner` e API de rede local |
| Emulador Android 36 | Instalação e abertura do APK, login dos dois perfis, logout, painel, lista e detalhe de pets, lista de veterinários, formulário de agendamento, agenda do Veterinário, histórico acessível offline e alternância de tema |

O arquivo gerado nesta estação está em `mobile/dist/PetCare-avaliacao-local.apk`. SHA-256 `F6C37099FB6F88BDBC314304203F4E210A55EB1C4E39FE0A015D9FC28B0E2AC1`.

A conferência do conteúdo do protótipo verificou as áreas de tutores, pets, consultas e veterinários, incluindo os indicadores coloridos, próximas consultas e os pets do tutor. A comparação visual tela a tela segue no roteiro de validação em aparelho. [Protótipo](https://rating-poppy-06170524.figma.site/)

## Aceite em aparelho e publicação

O roteiro segue em [roteiro-testes.md](roteiro-testes.md). A validação completa de câmera, galeria, TalkBack, fonte ampliada e atualização do APK exige Android físico. As capturas no iPhone seguem depois da instalação nesse aparelho. A usabilidade depende das cinco sessões com pessoas do público-alvo. A publicação exige acesso ao destino e credenciais de produção para disponibilizar a API em um endereço HTTPS externo.

[README](../README.md) · [Especificação](especificacao-tecnica.md) · [Backlog](backlog.csv) · [Publicação](../deploy/README.md)
