import type { Prisma, Consulta } from '@prisma/client';
import type { z } from 'zod';
import { bloquearConsulta, bloquearPet, bloquearVeterinario, filtroAlterados, incluirNomesConsulta, transacaoClinica } from '../models/clinica.model';
import { prisma } from '../models/prisma';
import { fimDaConsulta, validarExpediente } from '../utils/agenda';
import { ErroAplicacao } from '../utils/erros';
import type { Perfil } from '../validators/auth.validator';
import type { atendimentoSchema, cancelamentoSchema, consultaSchema, filtroConsultas } from '../validators/clinica.validator';

type DadosConsulta = z.infer<typeof consultaSchema>;
type Ator = { id: string; perfil: Perfil };
type Filtros = z.infer<typeof filtroConsultas>;
type Encerramento =
  | ({ status: 'CANCELADA' } & z.infer<typeof cancelamentoSchema>)
  | ({ status: 'REALIZADA' } & z.infer<typeof atendimentoSchema>);

function mesmosDados(consulta: Consulta, dados: DadosConsulta, ator: Ator, dataHora: Date): boolean {
  return consulta.criadoPorId === ator.id && consulta.petId === dados.petId &&
    consulta.veterinarioId === dados.veterinarioId && consulta.motivo === dados.motivo &&
    consulta.duracaoMinutos === dados.duracaoMinutos && consulta.dataHora.getTime() === dataHora.getTime();
}

function validarResponsavel(ator: Ator, dono: string | null): void {
  if (ator.perfil !== 'VETERINARIO' || ator.id !== dono) {
    throw new ErroAplicacao(403, 'SEM_PERMISSAO', 'A consulta pertence à agenda de outro veterinário.');
  }
}

export const consultaService = {
  async listar(ator: Ator, filtros: Filtros) {
    const servidorEm = new Date();
    const porPeriodo: Prisma.ConsultaWhereInput = filtros.de || filtros.ate ? {
      dataHora: { gte: filtros.de ? new Date(filtros.de) : undefined, lt: filtros.ate ? new Date(filtros.ate) : undefined },
    } : {};
    const dados = await prisma.consulta.findMany({
      where: {
        ...filtroAlterados(filtros.atualizadosDesde, servidorEm),
        ...(!filtros.atualizadosDesde && { status: filtros.status, veterinarioId: filtros.veterinarioId, ...porPeriodo }),
        ...(ator.perfil === 'VETERINARIO' && { veterinario: { usuarioId: ator.id } }),
      },
      include: incluirNomesConsulta,
      orderBy: [{ dataHora: 'asc' }, { id: 'asc' }],
    });
    return { dados, servidorEm };
  },

  async obter(id: string, ator: Ator) {
    const consulta = await prisma.consulta.findFirst({
      where: { id, excluidoEm: null, ...(ator.perfil === 'VETERINARIO' && { veterinario: { usuarioId: ator.id } }) },
      include: incluirNomesConsulta,
    });
    if (!consulta) throw new ErroAplicacao(404, 'NAO_ENCONTRADO', 'Consulta não encontrada nesta agenda.');
    return consulta;
  },

  agendar(id: string, dados: DadosConsulta, ator: Ator, somenteCriar = false) {
    const dataHora = new Date(dados.dataHora);
    return transacaoClinica(async (tx) => {
      await bloquearPet(tx, dados.petId);
      await bloquearVeterinario(tx, dados.veterinarioId);
      const anterior = await tx.consulta.findUnique({ where: { id }, include: incluirNomesConsulta });
      if (anterior) {
        if (!somenteCriar && mesmosDados(anterior, dados, ator, dataHora)) return { consulta: anterior, criada: false };
        throw new ErroAplicacao(409, 'ID_DUPLICADO', 'Existe um agendamento diferente com este identificador.');
      }
      validarExpediente(dataHora, dados.duracaoMinutos);
      const pet = await tx.pet.findFirst({
        where: { id: dados.petId, excluidoEm: null, tutor: { excluidoEm: null } }, select: { id: true },
      });
      if (!pet) throw new ErroAplicacao(409, 'PET_INATIVO', 'Escolha um pet ativo e sincronizado.');
      const profissional = await tx.veterinario.findFirst({
        where: { id: dados.veterinarioId, ativo: true, excluidoEm: null }, select: { id: true },
      });
      if (!profissional) throw new ErroAplicacao(409, 'VETERINARIO_INATIVO', 'Escolha um veterinário ativo e sincronizado.');
      const possiveisConflitos = await tx.consulta.findMany({
        where: {
          veterinarioId: dados.veterinarioId, excluidoEm: null, status: 'AGENDADA',
          dataHora: { lt: fimDaConsulta(dataHora, dados.duracaoMinutos) },
        },
        select: { dataHora: true, duracaoMinutos: true },
      });
      if (possiveisConflitos.some((outra) => fimDaConsulta(outra.dataHora, outra.duracaoMinutos) > dataHora)) {
        throw new ErroAplicacao(409, 'HORARIO_OCUPADO', 'O veterinário já tem uma consulta nesse intervalo. Escolha outro horário.');
      }
      const consulta = await tx.consulta.create({
        data: { ...dados, id, dataHora, criadoPorId: ator.id },
        include: incluirNomesConsulta,
      });
      return { consulta, criada: true };
    });
  },

  encerrar(id: string, ator: Ator, dados: Encerramento) {
    return transacaoClinica(async (tx) => {
      await bloquearConsulta(tx, id);
      const anterior = await tx.consulta.findFirst({ where: { id, excluidoEm: null }, include: incluirNomesConsulta });
      if (!anterior) throw new ErroAplicacao(404, 'NAO_ENCONTRADO', 'Consulta não encontrada.');
      if (dados.status === 'REALIZADA') {
        const veterinario = await tx.veterinario.findUnique({ where: { id: anterior.veterinarioId }, select: { usuarioId: true } });
        validarResponsavel(ator, veterinario?.usuarioId ?? null);
      }
      if (anterior.status !== 'AGENDADA') {
        if (anterior.status === dados.status && Object.entries(dados).every(([campo, valor]) => anterior[campo as keyof Consulta] === valor)) {
          return anterior;
        }
        throw new ErroAplicacao(409, 'CONSULTA_ENCERRADA', 'A consulta já está encerrada.');
      }
      return tx.consulta.update({ where: { id }, data: dados, include: incluirNomesConsulta });
    });
  },
};
