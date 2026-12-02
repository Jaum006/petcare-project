import { StyleSheet, Text, View } from 'react-native';

import { fontes, useTema, type Cores } from '@/theme';

/** Par "rótulo: valor" lido de uma vez pelo leitor de tela. */
export function LinhaInfo({ rotulo, valor }: { rotulo: string; valor: string }) {
  const { cores } = useTema();
  const styles = criarEstilos(cores);
  return (
    <View style={styles.linha} accessible accessibilityLabel={`${rotulo}: ${valor}`}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <Text style={styles.valor}>{valor}</Text>
    </View>
  );
}

function criarEstilos(cores: Cores) {
  return StyleSheet.create({
    linha: {
      gap: 2,
    },
    rotulo: {
      fontSize: fontes.pequena,
      color: cores.textoSecundario,
    },
    valor: {
      fontSize: fontes.normal,
      color: cores.texto,
    },
  });
}
