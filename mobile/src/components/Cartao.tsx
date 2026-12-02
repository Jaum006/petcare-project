import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { espacamento, fontes, raios, useTema, type Cores } from '@/theme';

/** Bloco com borda e título opcional, usado para agrupar informações. */
export function Cartao({ titulo, children }: { titulo?: string; children: ReactNode }) {
  const { cores } = useTema();
  const styles = criarEstilos(cores);
  return (
    <View style={styles.cartao}>
      {!!titulo && (
        <Text style={styles.titulo} accessibilityRole="header">
          {titulo}
        </Text>
      )}
      {children}
    </View>
  );
}

function criarEstilos(cores: Cores) {
  return StyleSheet.create({
    cartao: {
      backgroundColor: cores.fundo,
      borderRadius: raios.lg,
      borderWidth: 1,
      borderColor: cores.borda,
      padding: espacamento.md,
      marginBottom: espacamento.md,
      gap: espacamento.sm,
    },
    titulo: {
      fontSize: fontes.media,
      fontWeight: '700',
      color: cores.texto,
      marginBottom: espacamento.xs,
    },
  });
}
