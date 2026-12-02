import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTema, type Cores } from '@/theme';

import { BannerOffline } from './BannerOffline';

/** Estrutura base das telas logadas: aviso de offline no topo e o conteúdo abaixo. */
export function Tela({ children }: { children: ReactNode }) {
  const { cores } = useTema();
  const styles = criarEstilos(cores);
  return (
    <View style={styles.tela}>
      <BannerOffline />
      {children}
    </View>
  );
}

function criarEstilos(cores: Cores) {
  return StyleSheet.create({
    tela: {
      flex: 1,
      backgroundColor: cores.fundoSecundario,
    },
  });
}
