import type { ConfigContext, ExpoConfig } from 'expo/config';

export default function configurar({ config }: ConfigContext): Partial<ExpoConfig> {
  if (process.env.PETCARE_PERMITIR_HTTP_LOCAL !== '1') return config;
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (!url || !/^http:\/\/(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|127\.)/.test(url)) {
    throw new Error('PETCARE_PERMITIR_HTTP_LOCAL requer uma URL HTTP da rede privada.');
  }
  return {
    ...config,
    plugins: [...(config.plugins ?? []), ['expo-build-properties', { android: { usesCleartextTraffic: true } }]],
  };
}
