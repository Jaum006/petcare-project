import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { petService } from '../services/pet.service';
import { veterinarioService } from '../services/veterinario.service';
import { consultaService } from '../services/consulta.service';
import { vinculoSchema } from '../validators/auth.validator';
import {
  atendimentoSchema, cancelamentoSchema, consultaSchema, especie, filtroConsultas, filtroSincronizacao,
  petSchema, uuid, veterinarioSchema,
} from '../validators/clinica.validator';

const filtroPets = filtroSincronizacao.extend({ especie: especie.optional(), tutorId: uuid.optional() });

export const petController = {
  async listar(req: Request, res: Response) {
    res.json(await petService.listar(filtroPets.parse(req.query)));
  },
  async obter(req: Request, res: Response) {
    res.json(await petService.obter(uuid.parse(req.params.id)));
  },
  async criar(req: Request, res: Response) {
    const id = uuid.optional().parse(req.body?.id) ?? randomUUID();
    const { pet } = await petService.salvar(id, petSchema.parse(req.body), true);
    res.status(201).json(pet);
  },
  async salvar(req: Request, res: Response) {
    const { pet, criado } = await petService.salvar(uuid.parse(req.params.id), petSchema.parse(req.body));
    res.status(criado ? 201 : 200).json(pet);
  },
  async excluir(req: Request, res: Response) {
    await petService.excluir(uuid.parse(req.params.id));
    res.sendStatus(204);
  },
  async historico(req: Request, res: Response) {
    res.json(await petService.historico(uuid.parse(req.params.id)));
  },
  async sincronizarHistorico(req: Request, res: Response) {
    const { atualizadosDesde } = filtroSincronizacao.parse(req.query);
    res.json(await petService.sincronizarHistorico(atualizadosDesde));
  },
};

export const veterinarioController = {
  async listar(req: Request, res: Response) {
    res.json(await veterinarioService.listar(filtroSincronizacao.parse(req.query)));
  },
  async obter(req: Request, res: Response) {
    res.json(await veterinarioService.obter(uuid.parse(req.params.id)));
  },
  async criar(req: Request, res: Response) {
    const id = uuid.optional().parse(req.body?.id) ?? randomUUID();
    const { veterinario } = await veterinarioService.salvar(id, veterinarioSchema.parse(req.body), true);
    res.status(201).json(veterinario);
  },
  async salvar(req: Request, res: Response) {
    const { veterinario, criado } = await veterinarioService.salvar(uuid.parse(req.params.id), veterinarioSchema.parse(req.body));
    res.status(criado ? 201 : 200).json(veterinario);
  },
  async excluir(req: Request, res: Response) {
    await veterinarioService.excluir(uuid.parse(req.params.id));
    res.sendStatus(204);
  },
  async vincular(req: Request, res: Response) {
    const { email, crmv } = vinculoSchema.parse(req.body);
    res.json(await veterinarioService.vincular(uuid.parse(req.params.id), email, crmv));
  },
};

export const consultaController = {
  async listar(req: Request, res: Response) {
    res.json(await consultaService.listar(req.usuario!, filtroConsultas.parse(req.query)));
  },
  async obter(req: Request, res: Response) {
    res.json(await consultaService.obter(uuid.parse(req.params.id), req.usuario!));
  },
  async criar(req: Request, res: Response) {
    const id = uuid.optional().parse(req.body?.id) ?? randomUUID();
    const { consulta } = await consultaService.agendar(id, consultaSchema.parse(req.body), req.usuario!, true);
    res.status(201).json(consulta);
  },
  async agendar(req: Request, res: Response) {
    const { consulta, criada } = await consultaService.agendar(uuid.parse(req.params.id), consultaSchema.parse(req.body), req.usuario!);
    res.status(criada ? 201 : 200).json(consulta);
  },
  async cancelar(req: Request, res: Response) {
    res.json(await consultaService.encerrar(uuid.parse(req.params.id), req.usuario!, {
      status: 'CANCELADA', ...cancelamentoSchema.parse(req.body),
    }));
  },
  async realizar(req: Request, res: Response) {
    res.json(await consultaService.encerrar(uuid.parse(req.params.id), req.usuario!, {
      status: 'REALIZADA', ...atendimentoSchema.parse(req.body),
    }));
  },
};
