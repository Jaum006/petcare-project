import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros';
import { registrarRequisicoes } from './middlewares/registroRequisicoes';
import { rotas } from './routes';

export const app = express();

app.disable('x-powered-by');
if (env.TRUST_PROXY_HOPS) app.set('trust proxy', env.TRUST_PROXY_HOPS);
app.use(cors({ origin: env.NODE_ENV === 'production' ? env.CORS_ORIGINS : true }));
app.use(express.json({ limit: '1mb' }));
app.use(registrarRequisicoes);

app.use('/api', rotas);

app.use(rotaNaoEncontrada);
app.use(tratarErros);
