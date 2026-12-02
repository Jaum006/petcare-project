const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const resolver = config.resolver.resolveRequest;

// O Router 57 importa parse/stringify como funções CommonJS. A versão
// corrigida de query-string as disponibiliza na exportação padrão ESM.
config.resolver.resolveRequest = (context, nome, plataforma) => {
  if (nome === 'query-string' && context.originModulePath.split(path.sep).includes('expo-router')) {
    return { type: 'sourceFile', filePath: require.resolve('./src/utils/queryStringCompat.js') };
  }
  return (resolver ?? context.resolveRequest)(context, nome, plataforma);
};

module.exports = config;
