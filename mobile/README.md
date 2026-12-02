# PetCare App

Aplicativo React Native com Expo Router. A API precisa estar acessível para o primeiro login e para sincronizar as operações guardadas no SQLite.

## Executar

1. Instale as dependências com `npm ci`.
2. Copie `.env.example` para `.env` e atribua a `EXPO_PUBLIC_API_URL` a URL da API, incluindo `/api`. Para uso local no aparelho, utilize o IPv4 do computador.
3. Execute `npm start` e abra o QR code no Expo Go compatível com o SDK do projeto. Reinicie com `npm start -- --clear` depois de alterar as variáveis.

Use o [README principal](../README.md) para as contas de demonstração e o [roteiro](../docs/roteiro-testes.md) para validar os fluxos.

## Fluxos e funcionamento offline

- Busque, filtre ou ordene **tutores e pets**. A Recepção altera os registros e o Veterinário consulta. O detalhe do tutor mostra os pets ativos. As fotos são comprimidas localmente antes de entrar na fila.
- A Recepção encontra **Veterinários** em **Mais** e vincula uma conta pelo cadastro profissional. A criação e o vínculo de contas exigem conexão.
- Na **agenda**, a Recepção agenda e cancela. O Veterinário visualiza a própria agenda e informa diagnóstico e tratamento. O agendamento pendente só é confirmado após sincronização. Quando o horário já estiver ocupado, abra o registro recusado e escolha outro.
- Cada conta tem seu próprio SQLite. O logout preserva as pendências daquela conta. Ao atualizar uma instalação que ainda tem a sessão anterior, o app migra os registros legados de tutores preservando as operações pendentes.
- A sincronização roda na abertura do app, no retorno da conexão, ao salvar, e pelo botão **Sincronizar agora**. O app acompanha o tema do aparelho.

## Qualidade

```bash
npm run typecheck
npm run lint
npm test
npx expo-doctor
npx expo export --platform all
```

## Instalar a versão de avaliação

Para Android, configure a URL HTTPS da API no ambiente de build EAS e use o perfil `preview` de [eas.json](eas.json). Ele gera um APK. A assinatura e a associação ao projeto EAS usam a conta da equipe.

```bash
npx eas-cli build --platform android --profile preview
```

Para um APK de rede local, o Android SDK e o Java 21 precisam estar instalados. Em uma cópia de build com `.env` apontando para a rede privada, execute no PowerShell:

```powershell
$env:PETCARE_PERMITIR_HTTP_LOCAL = '1'
npx expo prebuild --platform android
Set-Location android
.\gradlew.bat :app:assembleRelease
```

O APK sai em `android/app/build/outputs/apk/release/`. A configuração local gerada pelo Expo usa a assinatura de desenvolvimento. Para iPhone, confirme primeiro a compatibilidade do Expo Go com o SDK ou prepare um build iOS assinado e distribua pela conta Apple da equipe.
