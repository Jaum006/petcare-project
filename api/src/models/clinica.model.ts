import { Prisma } from '@prisma/client';
import { prisma } from './prisma';

export const incluirNomesConsulta = {
  pet: { select: { id: true, nome: true } },
  veterinario: { select: { id: true, nome: true } },
} satisfies Prisma.ConsultaInclude;

export function filtroAlterados(desde?: string, ate?: Date) {
  return desde ? { atualizadoEm: { gte: new Date(desde), lte: ate } } : { excluidoEm: null };
}

export async function transacaoClinica<T>(operacao: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let tentativa = 0; ; tentativa++) {
    try {
      return await prisma.$transaction(operacao);
    } catch (erro) {
      const temporario = erro instanceof Prisma.PrismaClientKnownRequestError &&
        ['P1008', 'P2034', 'P2028'].includes(erro.code);
      if (!temporario || tentativa >= 3) throw erro;
      await new Promise((resolver) => setTimeout(resolver, 30 * (tentativa + 1)));
    }
  }
}

// A primeira escrita no SQLite reserva a transação de escrita. No PostgreSQL,
// o UPDATE sem mudança de valor também serializa operações no registro envolvido.
export function bloquearTutor(tx: Prisma.TransactionClient, id: string) {
  return tx.$executeRaw`UPDATE "Tutor" SET "cpf" = "cpf" WHERE "id" = ${id}`;
}

export function bloquearPet(tx: Prisma.TransactionClient, id: string) {
  return tx.$executeRaw`UPDATE "Pet" SET "sexo" = "sexo" WHERE "id" = ${id}`;
}

export function bloquearVeterinario(tx: Prisma.TransactionClient, id: string) {
  return tx.$executeRaw`UPDATE "Veterinario" SET "ativo" = "ativo" WHERE "id" = ${id}`;
}

export function bloquearConsulta(tx: Prisma.TransactionClient, id: string) {
  return tx.$executeRaw`UPDATE "Consulta" SET "status" = "status" WHERE "id" = ${id}`;
}
