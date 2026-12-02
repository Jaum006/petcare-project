import { Router } from 'express';
import { authRoutes } from './auth.routes';
import { consultaRoutes, petRoutes, veterinarioRoutes } from './clinica.routes';
import { tutorRoutes } from './tutor.routes';
import { prisma } from '../models/prisma';

export const rotas = Router();

rotas.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'indisponivel' });
  }
});

rotas.use('/auth', authRoutes);
rotas.use('/tutores', tutorRoutes);
rotas.use('/pets', petRoutes);
rotas.use('/veterinarios', veterinarioRoutes);
rotas.use('/consultas', consultaRoutes);
