import { Router } from 'express';
import { consultaController, petController, veterinarioController } from '../controllers/clinica.controller';
import { autenticar, autorizar } from '../middlewares/autenticacao';

const recepcao = autorizar('RECEPCAO');

export const petRoutes = Router();
petRoutes.use(autenticar);
petRoutes.get('/', petController.listar);
petRoutes.get('/historico', petController.sincronizarHistorico);
petRoutes.get('/:id/historico', petController.historico);
petRoutes.get('/:id', petController.obter);
petRoutes.post('/', recepcao, petController.criar);
petRoutes.put('/:id', recepcao, petController.salvar);
petRoutes.delete('/:id', recepcao, petController.excluir);

export const veterinarioRoutes = Router();
veterinarioRoutes.use(autenticar);
veterinarioRoutes.get('/', veterinarioController.listar);
veterinarioRoutes.get('/:id', veterinarioController.obter);
veterinarioRoutes.post('/', recepcao, veterinarioController.criar);
veterinarioRoutes.put('/:id', recepcao, veterinarioController.salvar);
veterinarioRoutes.put('/:id/vinculo', recepcao, veterinarioController.vincular);
veterinarioRoutes.delete('/:id', recepcao, veterinarioController.excluir);

export const consultaRoutes = Router();
consultaRoutes.use(autenticar);
consultaRoutes.get('/', consultaController.listar);
consultaRoutes.get('/:id', consultaController.obter);
consultaRoutes.post('/', recepcao, consultaController.criar);
consultaRoutes.put('/:id', recepcao, consultaController.agendar);
consultaRoutes.put('/:id/cancelar', recepcao, consultaController.cancelar);
consultaRoutes.put('/:id/realizar', autorizar('VETERINARIO'), consultaController.realizar);
