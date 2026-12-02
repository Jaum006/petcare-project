import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

type Resposta = { status: number; dados: any };
const prefixo = randomUUID().slice(0, 8);
const senha = 'teste-clinica-funcional';
const tutorId = randomUUID();
const tutorSemPetId = randomUUID();
const petId = randomUUID();
const outroPetId = randomUUID();
const veterinarioId = randomUUID();
const outroVeterinarioId = randomUUID();
const nascimentoFuturo = '2099-01-01';
const foto = 'data:image/jpeg;base64,/9j/2Q==';
let pasta: string | undefined;
let prisma: PrismaClient;
let servidor: Server;
let base: string;
let recepcao: string;
let veterinario: string;
let outroVeterinario: string;

function diaUtil() {
  const dia = new Date(Date.now() + 2 * 86_400_000);
  while (dia.getUTCDay() === 0) dia.setUTCDate(dia.getUTCDate() + 1);
  return dia.toISOString().slice(0, 10);
}

async function chamar(rota: string, token?: string, metodo = 'GET', corpo?: object): Promise<Resposta> {
  const resposta = await fetch(`${base}${rota}`, {
    method: metodo,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(corpo && { 'Content-Type': 'application/json' }) },
    body: corpo && JSON.stringify(corpo),
    signal: AbortSignal.timeout(10_000),
  });
  return { status: resposta.status, dados: resposta.status === 204 ? null : await resposta.json() };
}

async function entrar(email: string): Promise<string> {
  const resposta = await chamar('/auth/login', undefined, 'POST', { email, senha });
  expect(resposta.status).toBe(200);
  return resposta.dados.token;
}

function falha(resposta: Resposta, status: number, codigo: string) {
  expect(resposta.status).toBe(status);
  expect(resposta.dados.erro.codigo).toBe(codigo);
}

beforeAll(async () => {
  if (process.env.PETCARE_TEST_POSTGRES_URL) {
    process.env.DATABASE_URL = process.env.PETCARE_TEST_POSTGRES_URL;
  } else {
    pasta = await mkdtemp(join(tmpdir(), 'petcare-integration-'));
    const arquivo = join(pasta, 'integra.db');
    const banco = new DatabaseSync(arquivo);
    const migracoes = await readdir('prisma/migrations', { withFileTypes: true });
    for (const migracao of migracoes.filter((item) => item.isDirectory()).map((item) => item.name).sort()) {
      banco.exec(await readFile(join('prisma/migrations', migracao, 'migration.sql'), 'utf8'));
    }
    banco.close();
    process.env.DATABASE_URL = `file:${arquivo.replaceAll('\\', '/')}`;
  }
  process.env.JWT_SECRET = 'segredo-exclusivo-dos-testes-de-integracao-petcare-2026';
  const infra = await import('../models/prisma');
  prisma = infra.prisma;
  const { app } = await import('../app');
  servidor = await new Promise<Server>((resolver) => {
    const instancia = app.listen(0, '127.0.0.1', () => resolver(instancia));
  });
  const endereco = servidor.address();
  if (!endereco || typeof endereco === 'string') throw new Error('Servidor de teste indisponível.');
  base = `http://127.0.0.1:${endereco.port}/api`;

  const senhaHash = await bcrypt.hash(senha, 4);
  const contas = await Promise.all([
    prisma.usuario.create({ data: { nome: 'Recepção teste', email: `${prefixo}-r@example.com`, senhaHash, perfil: 'RECEPCAO' } }),
    prisma.usuario.create({ data: { nome: 'Veterinária teste', email: `${prefixo}-v@example.com`, senhaHash, perfil: 'VETERINARIO' } }),
    prisma.usuario.create({ data: { nome: 'Outro veterinário', email: `${prefixo}-ov@example.com`, senhaHash, perfil: 'VETERINARIO' } }),
  ]);
  await prisma.tutor.createMany({
    data: [
      { id: tutorId, nome: 'Tutor PetCare', cpf: '52998224725', telefone: '62999999999' },
      { id: tutorSemPetId, nome: 'Tutor sem pet', cpf: '11144477735', telefone: '62999999998' },
    ],
  });
  await prisma.veterinario.createMany({
    data: [
      { id: veterinarioId, usuarioId: contas[1].id, nome: contas[1].nome, crmv: 'GO-100000011' },
      { id: outroVeterinarioId, usuarioId: contas[2].id, nome: contas[2].nome, crmv: 'GO-100000012' },
    ],
  });
  await prisma.pet.createMany({
    data: [
      { id: petId, tutorId, nome: 'Thor de teste', especie: 'CAO', sexo: 'M' },
      { id: outroPetId, tutorId, nome: 'Estrela de teste', especie: 'GATO', sexo: 'F' },
    ],
  });
  [recepcao, veterinario, outroVeterinario] = await Promise.all(contas.map((conta) => entrar(conta.email)));
}, 45_000);

afterAll(async () => {
  if (servidor) await new Promise<void>((resolver, rejeitar) => servidor.close((erro) => erro ? rejeitar(erro) : resolver()));
  await prisma?.$disconnect();
  if (pasta) await rm(pasta, { recursive: true, force: true });
});

describe('Fluxos HTTP do PetCare com banco real', () => {
  it('protege os dados e o cadastro e valida sessão inválida e expirada', async () => {
    expect((await chamar('/health')).dados).toEqual({ status: 'ok' });
    const dados = { nome: 'Recepção Nova', email: `${prefixo}-novo@example.com`, senha, perfil: 'RECEPCAO' };
    falha(await chamar('/auth/cadastro', undefined, 'POST', dados), 401, 'NAO_AUTENTICADO');
    falha(await chamar('/auth/cadastro', veterinario, 'POST', dados), 403, 'SEM_PERMISSAO');
    const criada = await chamar('/auth/cadastro', recepcao, 'POST', dados);
    expect(criada.status).toBe(201);
    expect(criada.dados).not.toHaveProperty('token');
    expect((await chamar('/auth/me', await entrar(dados.email))).dados.usuario.email).toBe(dados.email);
    falha(await chamar('/pets', 'token-invalido'), 401, 'NAO_AUTENTICADO');
    const jwt = (await import('jsonwebtoken')).default;
    falha(await chamar('/pets', jwt.sign({}, process.env.JWT_SECRET!, { expiresIn: -1, subject: randomUUID() })), 401, 'NAO_AUTENTICADO');
  });

  it('garante CPF único inclusive em cadastros concorrentes', async () => {
    const tutor = { nome: 'Mesmo CPF', cpf: '12345678909', telefone: '62912345678' };
    const resultados = await Promise.all([chamar('/tutores', recepcao, 'POST', tutor), chamar('/tutores', recepcao, 'POST', tutor)]);
    expect(resultados.map((resposta) => resposta.status).sort()).toEqual([201, 409]);
    falha(resultados.find((r) => r.status === 409)!, 409, 'CPF_DUPLICADO');
  });

  it('cadastra e sincroniza pet com foto, valida peso/tutor/nascimento e bloqueia exclusão vinculada', async () => {
    const id = randomUUID();
    const corpo = { nome: 'Bolinha', tutorId, especie: 'CAO', sexo: 'M', peso: 4, fotoUri: foto };
    falha(await chamar(`/pets/${id}`, veterinario, 'PUT', corpo), 403, 'SEM_PERMISSAO');
    falha(await chamar(`/pets/${id}`, recepcao, 'PUT', { ...corpo, peso: -1 }), 400, 'VALIDACAO');
    falha(await chamar(`/pets/${id}`, recepcao, 'PUT', { ...corpo, dataNascimento: nascimentoFuturo }), 400, 'VALIDACAO');
    expect((await chamar(`/tutores/${tutorSemPetId}`, recepcao, 'DELETE')).status).toBe(204);
    falha(await chamar(`/pets/${id}`, recepcao, 'PUT', { ...corpo, tutorId: tutorSemPetId }), 409, 'TUTOR_INATIVO');
    expect((await chamar(`/pets/${id}`, recepcao, 'PUT', corpo)).status).toBe(201);
    expect((await chamar(`/pets/${id}`, recepcao, 'PUT', corpo)).status).toBe(200);
    const filtrados = await chamar('/pets?especie=CAO&busca=Bolinha', veterinario);
    expect(filtrados.dados.dados).toHaveLength(1);
    expect(filtrados.dados.dados[0].fotoUri).toBe(foto);
    falha(await chamar(`/tutores/${tutorId}`, recepcao, 'DELETE'), 409, 'TUTOR_COM_PETS');
    expect((await chamar(`/pets/${id}`, recepcao, 'DELETE')).status).toBe(204);
    const alterados = await chamar('/pets?atualizadosDesde=1970-01-01T00%3A00%3A00Z', veterinario);
    expect(alterados.dados.dados.find((pet: { id: string }) => pet.id === id).excluidoEm).toBeTruthy();
  });

  it('controla criação, vinculação, unicidade e exclusão de veterinários', async () => {
    const corpo = { nome: 'Dra. Cora', crmv: 'GO-100000013', especialidade: 'Clínica' };
    falha(await chamar('/veterinarios', veterinario, 'POST', corpo), 403, 'SEM_PERMISSAO');
    const resultados = await Promise.all([chamar('/veterinarios', recepcao, 'POST', corpo), chamar('/veterinarios', recepcao, 'POST', corpo)]);
    expect(resultados.map((r) => r.status).sort()).toEqual([201, 409]);
    falha(resultados.find((r) => r.status === 409)!, 409, 'CRMV_DUPLICADO');
    const id = resultados.find((r) => r.status === 201)!.dados.id;
    const dados = { nome: 'Dra. Cora', email: `${prefixo}-cora@example.com`, senha, perfil: 'VETERINARIO', veterinarioId: id, crmv: corpo.crmv };
    falha(await chamar('/auth/cadastro', recepcao, 'POST', { ...dados, crmv: 'GO-99999' }), 409, 'VINCULO_INDISPONIVEL');
    const conta = await chamar('/auth/cadastro', recepcao, 'POST', dados);
    expect(conta.status).toBe(201);
    expect((await chamar(`/veterinarios/${id}`, recepcao)).dados.usuarioId).toBe(conta.dados.usuario.id);
    falha(await chamar('/auth/cadastro', recepcao, 'POST', { ...dados, email: `${prefixo}-duplicado@example.com` }), 409, 'VINCULO_INDISPONIVEL');
    expect((await chamar(`/veterinarios/${id}`, recepcao, 'DELETE')).status).toBe(204);
    expect((await chamar('/veterinarios', recepcao, 'POST', corpo)).status).toBe(201);
  });

  it('serializa agendas entre aparelhos, valida expediente e mantém horário consecutivo', async () => {
    const dia = diaUtil();
    const corpo = { petId, veterinarioId, dataHora: `${dia}T10:00:00-03:00`, duracaoMinutos: 30, motivo: 'Avaliação' };
    const id = randomUUID();
    falha(await chamar(`/consultas/${id}`, recepcao, 'PUT', { ...corpo, dataHora: `${dia}T17:45:00-03:00` }), 400, 'VALIDACAO');
    falha(await chamar(`/consultas/${id}`, recepcao, 'PUT', { ...corpo, dataHora: `${dia}T07:59:00-03:00` }), 400, 'VALIDACAO');
    falha(await chamar(`/consultas/${id}`, recepcao, 'PUT', { ...corpo, dataHora: '2100-01-03T10:00:00-03:00' }), 400, 'VALIDACAO');
    const colidiuId = randomUUID();
    const concorrentes = await Promise.all([
      chamar(`/consultas/${id}`, recepcao, 'PUT', corpo),
      chamar(`/consultas/${colidiuId}`, recepcao, 'PUT', { ...corpo, petId: outroPetId }),
    ]);
    expect(concorrentes.map((r) => r.status).sort()).toEqual([201, 409]);
    falha(concorrentes.find((r) => r.status === 409)!, 409, 'HORARIO_OCUPADO');
    const anterior = concorrentes.find((r) => r.status === 201)!.dados;
    expect((await chamar(`/consultas/${anterior.id}`, recepcao, 'PUT', { ...corpo, petId: anterior.petId })).status).toBe(200);
    const seguinte = { ...corpo, dataHora: `${dia}T10:30:00-03:00` };
    expect((await chamar(`/consultas/${randomUUID()}`, recepcao, 'PUT', seguinte)).status).toBe(201);
    falha(await chamar(`/pets/${anterior.petId}`, recepcao, 'DELETE'), 409, 'CONSULTA_AGENDADA');

    const agenda = await chamar(`/consultas?status=AGENDADA&veterinarioId=${veterinarioId}&de=${encodeURIComponent(`${dia}T00:00:00-03:00`)}`, recepcao);
    expect(agenda.dados.dados).toHaveLength(2);
    expect((await chamar('/consultas', veterinario)).dados.dados).toHaveLength(2);
    expect((await chamar('/consultas', outroVeterinario)).dados.dados).toHaveLength(0);
    falha(await chamar(`/consultas/${anterior.id}`, outroVeterinario), 404, 'NAO_ENCONTRADO');

    const cancelamento = { motivoCancelamento: 'Solicitação do tutor' };
    falha(await chamar(`/consultas/${anterior.id}/cancelar`, recepcao, 'PUT', {}), 400, 'VALIDACAO');
    expect((await chamar(`/consultas/${anterior.id}/cancelar`, recepcao, 'PUT', cancelamento)).dados.status).toBe('CANCELADA');
    expect((await chamar(`/consultas/${anterior.id}/cancelar`, recepcao, 'PUT', cancelamento)).status).toBe(200);
    expect((await chamar(`/consultas/${randomUUID()}`, recepcao, 'PUT', corpo)).status).toBe(201);
  });

  it('registra atendimento somente pelo responsável e preserva histórico após exclusão lógica', async () => {
    const id = randomUUID();
    const novoPet = randomUUID();
    const criado = await chamar(`/pets/${novoPet}`, recepcao, 'PUT', { nome: 'Pet do histórico', tutorId, especie: 'OUTRO', sexo: 'F' });
    expect(criado.status).toBe(201);
    const corpo = { petId: novoPet, veterinarioId: outroVeterinarioId, dataHora: `${diaUtil()}T08:00:00-03:00`, motivo: 'Rotina' };
    expect((await chamar(`/consultas/${id}`, recepcao, 'PUT', corpo)).status).toBe(201);
    const atendimento = { diagnostico: 'Avaliação normal', tratamento: 'Acompanhamento preventivo' };
    falha(await chamar(`/consultas/${id}/realizar`, veterinario, 'PUT', atendimento), 403, 'SEM_PERMISSAO');
    falha(await chamar(`/consultas/${id}/realizar`, recepcao, 'PUT', atendimento), 403, 'SEM_PERMISSAO');
    falha(await chamar(`/consultas/${id}/realizar`, outroVeterinario, 'PUT', { diagnostico: 'Avaliação' }), 400, 'VALIDACAO');
    expect((await chamar(`/consultas/${id}/realizar`, outroVeterinario, 'PUT', atendimento)).dados.status).toBe('REALIZADA');
    expect((await chamar(`/consultas/${id}/realizar`, outroVeterinario, 'PUT', atendimento)).status).toBe(200);
    falha(await chamar(`/consultas/${id}/cancelar`, recepcao, 'PUT', { motivoCancelamento: 'Outro motivo' }), 409, 'CONSULTA_ENCERRADA');
    expect((await chamar(`/pets/${novoPet}`, recepcao, 'DELETE')).status).toBe(204);
    expect((await chamar(`/veterinarios/${outroVeterinarioId}`, recepcao, 'DELETE')).status).toBe(204);
    const historico = await chamar(`/pets/${novoPet}/historico`, veterinario);
    expect(historico.dados[0]).toMatchObject({ id, ...atendimento });
    const incremental = await chamar('/pets/historico?atualizadosDesde=1970-01-01T00%3A00%3A00Z', veterinario);
    expect(incremental.dados.dados.some((consulta: { id: string }) => consulta.id === id)).toBe(true);
  });
});
