import type { z } from 'zod';
import { bloquearPet, bloquearTutor, filtroAlterados, incluirNomesConsulta, transacaoClinica } from '../models/clinica.model';
import { prisma } from '../models/prisma';
import { ErroAplicacao } from '../utils/erros';
import { diaNaClinica } from '../utils/agenda';
import type { filtroSincronizacao, petSchema } from '../validators/clinica.validator';

type DadosPet = z.infer<typeof petSchema>;
type Filtros = z.infer<typeof filtroSincronizacao> & { especie?: DadosPet['especie']; tutorId?: string };

export const petService = {
  async listar(filtros: Filtros) {
    const servidorEm = new Date();
    const dados = await prisma.pet.findMany({
      where: {
        ...filtroAlterados(filtros.atualizadosDesde, servidorEm),
        ...(!filtros.atualizadosDesde && {
          especie: filtros.especie, tutorId: filtros.tutorId,
          nome: filtros.busca ? { contains: filtros.busca } : undefined,
        }),
      },
      orderBy: [{ nome: 'asc' }, { id: 'asc' }],
    });
    return { dados, servidorEm };
  },

  async obter(id: string) {
    const pet = await prisma.pet.findFirst({ where: { id, excluidoEm: null } });
    if (!pet) throw new ErroAplicacao(404, 'NAO_ENCONTRADO', 'Pet não encontrado.');
    return pet;
  },

  async salvar(id: string, dados: DadosPet, somenteCriar = false) {
    if (dados.dataNascimento && dados.dataNascimento > diaNaClinica(new Date())) {
      throw new ErroAplicacao(400, 'VALIDACAO', 'A data de nascimento não pode ser futura.', [
        { campo: 'dataNascimento', mensagem: 'Escolha uma data até hoje.' },
      ]);
    }
    return transacaoClinica(async (tx) => {
      await bloquearTutor(tx, dados.tutorId);
      const tutor = await tx.tutor.findFirst({ where: { id: dados.tutorId, excluidoEm: null }, select: { id: true } });
      if (!tutor) throw new ErroAplicacao(409, 'TUTOR_INATIVO', 'Escolha um tutor ativo e sincronizado.');
      await bloquearPet(tx, id);
      const existente = await tx.pet.findUnique({ where: { id }, select: { excluidoEm: true } });
      if (existente && somenteCriar) throw new ErroAplicacao(409, 'ID_DUPLICADO', 'Já existe um pet com este id.');
      if (existente?.excluidoEm) throw new ErroAplicacao(409, 'REGISTRO_EXCLUIDO', 'Este pet foi excluído em outro aparelho.');
      const registro = { ...dados, dataNascimento: dados.dataNascimento ? new Date(dados.dataNascimento) : null };
      const pet = existente
        ? await tx.pet.update({ where: { id }, data: registro })
        : await tx.pet.create({ data: { ...registro, id } });
      return { pet, criado: !existente };
    });
  },

  excluir(id: string) {
    return transacaoClinica(async (tx) => {
      await bloquearPet(tx, id);
      const existente = await tx.pet.findUnique({ where: { id }, select: { excluidoEm: true } });
      if (!existente) throw new ErroAplicacao(404, 'NAO_ENCONTRADO', 'Pet não encontrado.');
      if (existente.excluidoEm) return;
      if (await tx.consulta.count({ where: { petId: id, status: 'AGENDADA', excluidoEm: null } })) {
        throw new ErroAplicacao(409, 'CONSULTA_AGENDADA', 'Cancele ou conclua as consultas do pet antes de excluí-lo.');
      }
      await tx.pet.update({ where: { id }, data: { excluidoEm: new Date() } });
    });
  },

  async historico(petId: string) {
    if (!await prisma.pet.findUnique({ where: { id: petId }, select: { id: true } })) {
      throw new ErroAplicacao(404, 'NAO_ENCONTRADO', 'Pet não encontrado.');
    }
    return prisma.consulta.findMany({
      where: { petId, status: 'REALIZADA', excluidoEm: null },
      include: incluirNomesConsulta,
      orderBy: [{ dataHora: 'desc' }, { id: 'asc' }],
    });
  },

  async sincronizarHistorico(desde?: string) {
    const servidorEm = new Date();
    const dados = await prisma.consulta.findMany({
      where: { ...filtroAlterados(desde, servidorEm), status: 'REALIZADA' },
      include: incluirNomesConsulta,
      orderBy: [{ dataHora: 'desc' }, { id: 'asc' }],
    });
    return { dados, servidorEm };
  },
};
