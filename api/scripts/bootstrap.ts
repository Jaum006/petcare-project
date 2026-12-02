import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { cadastroSchema } from '../src/validators/auth.validator';

const prisma = new PrismaClient();

async function main() {
  const conta = cadastroSchema.parse({
    perfil: 'RECEPCAO', nome: process.env.BOOTSTRAP_NOME,
    email: process.env.BOOTSTRAP_EMAIL, senha: process.env.BOOTSTRAP_SENHA,
  });
  if (conta.senha.length < 14) throw new Error('Defina BOOTSTRAP_SENHA com pelo menos 14 caracteres.');
  const existente = await prisma.usuario.findUnique({ where: { email: conta.email } });
  if (existente) {
    if (existente.perfil !== 'RECEPCAO') throw new Error('O e-mail já pertence a uma conta de outro perfil.');
    console.log('A conta de Recepção já está configurada.');
    return;
  }
  const senhaHash = await bcrypt.hash(conta.senha, 10);
  await prisma.usuario.create({ data: { nome: conta.nome, email: conta.email, perfil: conta.perfil, senhaHash } });
  console.log('Conta inicial de Recepção criada.');
}

main().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : 'Falha ao configurar a conta inicial.');
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
