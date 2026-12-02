import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authController } from '../controllers/auth.controller';
import { autenticar, autorizar } from '../middlewares/autenticacao';

export const authRoutes = Router();

const limitarLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (_req, res) => res.status(429).json({
    erro: { codigo: 'MUITAS_TENTATIVAS', mensagem: 'Aguarde alguns minutos antes de tentar entrar novamente.', detalhes: [] },
  }),
});

authRoutes.post('/cadastro', autenticar, autorizar('RECEPCAO'), authController.cadastrar);
authRoutes.post('/login', limitarLogin, authController.entrar);
authRoutes.get('/me', autenticar, authController.usuarioAtual);
