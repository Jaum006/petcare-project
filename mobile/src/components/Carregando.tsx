import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { espacamento, fontes, useTema, type Cores } from '@/theme';

export function Carregando({ mensagem = 'Carregando...' }: { mensagem?: string }) {
  const { cores } = useTema();
  const styles = criarEstilos(cores);
  return (
    <View style={styles.container} accessible accessibilityRole="progressbar" accessibilityLabel={mensagem}>
      <ActivityIndicator size="large" color={cores.primariaTexto} />
      <Text style={styles.texto}>{mensagem}</Text>
    </View>
  );
}

function criarEstilos(cores: Cores) {
  return StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: espacamento.md,
      padding: espacamento.xl,
    },
    texto: {
      fontSize: fontes.normal,
      color: cores.textoSecundario,
    },
  });
}
