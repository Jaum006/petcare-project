import { useColorScheme } from 'react-native';

/**
 * Tema visual do PetCare, baseado no protótipo do Figma
 * (https://rating-poppy-06170524.figma.site/).
 * As combinações de cor de texto e fundo foram escolhidas para ter contraste
 * de pelo menos 4,5:1 (WCAG AA). Ex.: texto branco sobre o roxo primário.
 */
export const cores = {
  primaria: '#7C3AED',
  primariaTexto: '#5B21B6',
  primariaPressionada: '#5B21B6',
  primariaEscura: '#5B21B6',
  primariaClara: '#EDE9FE',
  secundaria: '#0D9488',
  secundariaTexto: '#0F766E',
  secundariaClara: '#CCFBF1',
  alerta: '#F59E0B',
  alertaTexto: '#92400E',
  alertaClara: '#FEF3C7',
  perigo: '#DC2626',
  perigoTexto: '#B91C1C',
  perigoClara: '#FEE2E2',
  branco: '#FFFFFF',
  fundo: '#FFFFFF',
  fundoSecundario: '#F9FAFB',
  borda: '#E5E7EB',
  bordaForte: '#6B7280',
  texto: '#111827',
  textoSecundario: '#4B5563',
  textoSuave: '#6B7280',
};

export const espacamento = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const fontes = {
  pequena: 13,
  normal: 16,
  media: 18,
  grande: 22,
  titulo: 28,
};

export const raios = {
  sm: 8,
  md: 12,
  lg: 16,
  redondo: 999,
};

/** Área mínima de toque recomendada para acessibilidade (48dp). */
export const TAMANHO_MINIMO_TOQUE = 48;

/** Cabeçalho roxo com título branco, usado em todas as telas com cabeçalho. */
export const opcoesCabecalho = {
  headerStyle: { backgroundColor: cores.primaria },
  headerTintColor: cores.branco,
  headerTitleStyle: { fontWeight: '700' as const },
};

export type Cores = typeof cores;

export const coresEscuras: Cores = {
  ...cores,
  primariaTexto: '#C4B5FD',
  primariaEscura: '#DDD6FE',
  primariaClara: '#342456',
  secundaria: '#2DD4BF',
  secundariaTexto: '#99F6E4',
  secundariaClara: '#123E3A',
  alertaTexto: '#FDE68A',
  alertaClara: '#412F14',
  perigo: '#B91C1C',
  perigoTexto: '#FECACA',
  perigoClara: '#462424',
  fundo: '#151420',
  fundoSecundario: '#1F1D2C',
  borda: '#39354C',
  bordaForte: '#9189A6',
  texto: '#FAF8FF',
  textoSecundario: '#D1CBDD',
  textoSuave: '#B0AAC1',
};

const cabecalhoEscuro = {
  ...opcoesCabecalho,
  headerStyle: { backgroundColor: coresEscuras.fundo },
};

export function useTema() {
  const escuro = useColorScheme() === 'dark';
  return { escuro, cores: escuro ? coresEscuras : cores, opcoesCabecalho: escuro ? cabecalhoEscuro : opcoesCabecalho };
}
