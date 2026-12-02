import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { SyncProvider } from '@/contexts/SyncContext';
import { useTema } from '@/theme';

// Mantém a tela de abertura visível até sabermos se existe sessão salva.
SplashScreen.preventAutoHideAsync();

/**
 * O login é público. A Recepção também pode abrir o cadastro de funcionários.
 */
function NavegacaoPrincipal() {
  const { cores, opcoesCabecalho } = useTema();
  const { usuario, carregando } = useAuth();
  const logado = usuario !== null;

  useEffect(() => {
    if (!carregando) {
      SplashScreen.hideAsync();
    }
  }, [carregando]);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cores.fundo } }}>
      <Stack.Protected guard={logado}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!logado}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={usuario?.perfil === 'RECEPCAO'}>
        <Stack.Screen name="cadastro" options={{ ...opcoesCabecalho, headerShown: true, title: 'Criar conta' }} />
      </Stack.Protected>
    </Stack>
  );
}

function SessaoDoApp() {
  const { usuario } = useAuth();
  return <SyncProvider key={usuario?.id ?? 'sem-conta'}><NavegacaoPrincipal /></SyncProvider>;
}

export default function LayoutRaiz() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <SessaoDoApp />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
