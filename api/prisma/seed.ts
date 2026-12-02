import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { diaNaClinica } from '../src/utils/agenda';

const prisma = new PrismaClient();
const ids = {
  rafael: 'b1f6f0a2-6d3e-4c1a-9f10-000000000001',
  juliana: 'b1f6f0a2-6d3e-4c1a-9f10-000000000002',
  ana: 'a0c3e7d1-2b4f-4e8a-8c21-000000000001',
  bruno: 'a0c3e7d1-2b4f-4e8a-8c21-000000000002',
  marta: 'a0c3e7d1-2b4f-4e8a-8c21-000000000003',
  thor: 'c4d2a9e8-7f1b-4d3c-a6e5-000000000001',
  mia: 'c4d2a9e8-7f1b-4d3c-a6e5-000000000002',
  pacoca: 'c4d2a9e8-7f1b-4d3c-a6e5-000000000003',
  agendada: 'fdd29d98-44e0-4b78-9ccb-000000000001',
  realizada: 'fdd29d98-44e0-4b78-9ccb-000000000002',
  cancelada: 'fdd29d98-44e0-4b78-9ccb-000000000003',
};

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Use db:bootstrap para configurar produção.');
  const senha = process.env.SEED_SENHA_PADRAO;
  if (!senha || senha.length < 6 || Buffer.byteLength(senha) > 72) throw new Error('Defina uma SEED_SENHA_PADRAO válida.');
  const senhaHash = await bcrypt.hash(senha, 10);

  await prisma.$transaction(async (tx) => {
    const recepcao = await tx.usuario.upsert({
      where: { email: 'recepcao@petcare.com' }, update: {},
      create: { nome: 'Carla Recepção', email: 'recepcao@petcare.com', senhaHash, perfil: 'RECEPCAO' },
    });
    const usuarioVet = await tx.usuario.upsert({
      where: { email: 'veterinario@petcare.com' }, update: {},
      create: { nome: 'Dr. Rafael Souza', email: 'veterinario@petcare.com', senhaHash, perfil: 'VETERINARIO' },
    });

    for (const veterinario of [
      { id: ids.rafael, usuarioId: usuarioVet.id, nome: 'Dr. Rafael Souza', crmv: 'GO-12345', especialidade: 'Clínica geral' },
      { id: ids.juliana, nome: 'Dra. Juliana Lima', crmv: 'GO-67890', especialidade: 'Dermatologia' },
    ]) {
      await tx.veterinario.upsert({ where: { id: veterinario.id }, update: {}, create: veterinario });
    }
    for (const tutor of [
      { id: ids.ana, nome: 'Ana Paula Martins', cpf: '52998224725', telefone: '62991234567', email: 'ana.martins@example.com',
        cep: '74605010', logradouro: 'Avenida Universitária', numero: '1440', bairro: 'Setor Leste Universitário', cidade: 'Goiânia', uf: 'GO' },
      { id: ids.bruno, nome: 'Bruno Almeida', cpf: '11144477735', telefone: '62998765432', email: 'bruno.almeida@example.com' },
      { id: ids.marta, nome: 'Marta Oliveira', cpf: '46813579282', telefone: '62991231234', email: 'marta.oliveira@example.com' },
    ]) {
      await tx.tutor.upsert({ where: { id: tutor.id }, update: {}, create: tutor });
    }
    for (const pet of [
      { id: ids.thor, tutorId: ids.ana, nome: 'Thor', especie: 'CAO', raca: 'Golden Retriever', sexo: 'M', peso: 32.5 },
      { id: ids.mia, tutorId: ids.ana, nome: 'Mia', especie: 'GATO', raca: 'Siamês', sexo: 'F', peso: 4.1 },
      { id: ids.pacoca, tutorId: ids.bruno, nome: 'Paçoca', especie: 'CAO', raca: 'SRD', sexo: 'F', peso: 12 },
    ]) {
      await tx.pet.upsert({ where: { id: pet.id }, update: {}, create: pet });
    }
    await tx.pet.updateMany({ where: { id: ids.pacoca, especie: 'SRD' }, data: { especie: 'CAO', raca: 'SRD' } });

    const agora = new Date();
    const hoje = diaNaClinica(agora);
    const proximo = new Date(`${hoje}T16:00:00-03:00`);
    while (proximo <= agora || proximo.getUTCDay() === 0) proximo.setUTCDate(proximo.getUTCDate() + 1);
    const exames = [
      { id: ids.agendada, petId: ids.thor, status: 'AGENDADA', motivo: 'Retorno', dataHora: proximo },
      { id: ids.realizada, petId: ids.thor, status: 'REALIZADA', motivo: 'Consulta de rotina',
        dataHora: new Date(`${hoje}T09:00:00-03:00`), diagnostico: 'Avaliação de rotina', tratamento: 'Acompanhamento preventivo' },
      { id: ids.cancelada, petId: ids.mia, status: 'CANCELADA', motivo: 'Avaliação',
        dataHora: new Date(`${hoje}T11:00:00-03:00`), motivoCancelamento: 'Solicitação do tutor' },
    ];
    for (const consulta of exames) {
      await tx.consulta.upsert({
        where: { id: consulta.id }, update: {},
        create: { ...consulta, veterinarioId: ids.rafael, criadoPorId: recepcao.id },
      });
    }
  });
  console.log('Dados de demonstração disponíveis para Recepção e Veterinário.');
}

main().catch((erro: unknown) => {
  console.error(erro);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
