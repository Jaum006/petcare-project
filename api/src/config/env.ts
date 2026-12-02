import 'dotenv/config';
import { z } from 'zod';

const esquemaAmbiente = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL não definida'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET deve ter pelo menos 32 caracteres'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  CORS_ORIGINS: z.string().default('').transform((texto) => texto.split(',').map((origem) => origem.trim()).filter(Boolean)),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
}).superRefine((dados, contexto) => {
  if (dados.NODE_ENV === 'production' && (dados.JWT_SECRET.length < 48 || dados.JWT_SECRET.startsWith('troque-'))) {
    contexto.addIssue({ code: 'custom', path: ['JWT_SECRET'], message: 'Em produção use uma chave aleatória com pelo menos 48 caracteres.' });
  }
});

const resultado = esquemaAmbiente.safeParse(process.env);

if (!resultado.success) {
  const problemas = resultado.error.issues.map((issue) => `- ${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Variáveis de ambiente inválidas. Confira o arquivo .env:\n${problemas.join('\n')}`);
}

export const env = resultado.data;
