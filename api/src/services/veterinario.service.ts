import type { z } from 'zod';
import { bloquearVeterinario, filtroAlterados, transacaoClinica } from '../models/clinica.model';
import { prisma } from '../models/prisma';
import { ErroAplicacao } from '../utils/erros';
import type { filtroSincronizacao, veterinarioSchema } from '../validators/clinica.validator';

type DadosVeterinario = z.infer<typeof veterinarioSchema>;

export const veterinarioService = {
  async listar(filtros: z.infer<typeof filtroSincronizacao>) {
    const servidorEm = new Date();
    const dados = await prisma.veterinario.findMany({
      where: {
        ...filtroAlterados(filtros.atualizadosDesde, servidorEm),
        ...(!filtros.atualizadosDesde && filtros.busca && {
          OR: [{ nome: { contains: filtros.busca } }, { crmv: { contains: filtros.busca.toUpperCase() } }],
        }),
      },
      orderBy: [{ nome: 'asc' }, { id: 'asc' }],
    });
    return { dados, servidorEm };
  },

  async obter(id: string) {
    const veterinario = await prisma.veterinario.findFirst({ where: { id, excluidoEm: null } });
    if (!veterinario) throw new ErroAplicacao(404, 'NAO_ENCONTRADO', 'Veterinário não encontrado.');
    return veterinario;
  },

  vincular(id: string, email: string, crmv: string) {
    return transacaoClinica(async (tx) => {
      await bloquearVeterinario(tx, id);
      const veterinario = await tx.veterinario.findFirst({ where: { id, crmv, ativo: true, excluidoEm: null } });
      const conta = await tx.usuario.findFirst({ where: { email, perfil: 'VETERINARIO' }, select: { id: true } });
      if (!veterinario || !conta || (veterinario.usuarioId && veterinario.usuarioId !== conta.id)) {
        throw new ErroAplicacao(409, 'VINCULO_INDISPONIVEL', 'Confira o CRMV e o e-mail da conta de veterinário.');
      }
      return tx.veterinario.update({ where: { id }, data: { usuarioId: conta.id } });
    });
  },

  salvar(id: string, dados: DadosVeterinario, somenteCriar = false) {
    return transacaoClinica(async (tx) => {
      await bloquearVeterinario(tx, id);
      const existente = await tx.veterinario.findUnique({ where: { id }, select: { excluidoEm: true } });
      if (existente && somenteCriar) throw new ErroAplicacao(409, 'ID_DUPLICADO', 'Já existe um veterinário com este id.');
      if (existente?.excluidoEm) throw new ErroAplicacao(409, 'REGISTRO_EXCLUIDO', 'Este veterinário foi excluído em outro aparelho.');
      const outro = await tx.veterinario.findFirst({ where: { crmv: dados.crmv, excluidoEm: null, id: { not: id } } });
      if (outro) throw new ErroAplicacao(409, 'CRMV_DUPLICADO', 'Já existe um veterinário com este CRMV.');
      const veterinario = existente
        ? await tx.veterinario.update({ where: { id }, data: dados })
        : await tx.veterinario.create({ data: { ...dados, id } });
      return { veterinario, criado: !existente };
    });
  },

  excluir(id: string) {
    return transacaoClinica(async (tx) => {
      await bloquearVeterinario(tx, id);
      const existente = await tx.veterinario.findUnique({ where: { id }, select: { excluidoEm: true } });
      if (!existente) throw new ErroAplicacao(404, 'NAO_ENCONTRADO', 'Veterinário não encontrado.');
      if (existente.excluidoEm) return;
      if (await tx.consulta.count({ where: { veterinarioId: id, status: 'AGENDADA', excluidoEm: null } })) {
        throw new ErroAplicacao(409, 'CONSULTA_AGENDADA', 'Cancele ou conclua as consultas do profissional antes de excluí-lo.');
      }
      await tx.veterinario.update({ where: { id }, data: { excluidoEm: new Date(), ativo: false } });
    });
  },
};
