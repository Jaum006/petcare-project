import { randomUUID } from 'expo-crypto';
import type { Consulta, DadosConsulta, DadosPet, DadosVeterinario, Entidade, EntidadesClinica, Local, Pet, Veterinario } from '@/types/clinica';
import { buscarTutorPorId } from '@/repositories/tutorRepository';
import { listarRegistros, obterRegistro, salvarOperacao, confirmarOperacao, receberRegistros } from '@/repositories/clinicaRepository';
import { diaNaClinica } from '@/utils/agenda';
import { requisicao } from './api';

function novoRegistro() {
  const agora = new Date().toISOString();
  return { id: randomUUID(), criadoEm: agora, atualizadoEm: agora, excluidoEm: null };
}

export async function salvarPet(dados: DadosPet, anterior?: Local<Pet>) {
  const tutor = await buscarTutorPorId(dados.tutorId);
  if (!tutor) throw new Error('Selecione um tutor ativo.');
  if (dados.peso !== null && (!Number.isFinite(dados.peso) || dados.peso <= 0)) {
    throw new Error('O peso precisa ser maior que zero.');
  }
  if (dados.dataNascimento && dados.dataNascimento > diaNaClinica()) {
    throw new Error('A data de nascimento não pode ser futura.');
  }
  if (!dados.nome.trim() || dados.nome.trim().length > 100) throw new Error('Informe um nome entre 1 e 100 caracteres.');
  const pet = { ...(anterior ?? novoRegistro()), ...dados, nome: dados.nome.trim(), atualizadoEm: new Date().toISOString() };
  await salvarOperacao('pets', pet, 'upsert');
  return pet.id;
}

export async function salvarVeterinario(dados: DadosVeterinario, anterior?: Local<Veterinario>) {
  if (!dados.nome.trim() || dados.nome.trim().length > 100) throw new Error('Informe um nome entre 1 e 100 caracteres.');
  const crmv = dados.crmv.trim().toUpperCase();
  if (!/^[A-Z]{2}-[0-9]{1,12}$/.test(crmv)) throw new Error('Use o CRMV no formato GO-12345.');
  if (dados.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) throw new Error('Informe um e-mail válido.');
  const existentes = await listarRegistros('veterinarios');
  if (existentes.some((registro) => registro.id !== anterior?.id && registro.crmv === crmv)) {
    throw new Error('Já existe um veterinário com este CRMV.');
  }
  const vet = {
    ...(anterior ?? { ...novoRegistro(), usuarioId: null }),
    ...dados, nome: dados.nome.trim(), crmv, atualizadoEm: new Date().toISOString(),
  };
  await salvarOperacao('veterinarios', vet, 'upsert');
  return vet.id;
}

export async function excluirRegistro<T extends 'pets' | 'veterinarios'>(entidade: T, registro: EntidadesClinica[T]) {
  const consultas = await listarRegistros('consultas');
  if (consultas.some((consulta) => consulta.status === 'AGENDADA' &&
    (entidade === 'pets' ? consulta.petId === registro.id : consulta.veterinarioId === registro.id))) {
    throw new Error('Cancele ou conclua as consultas agendadas antes de excluir.');
  }
  await salvarOperacao(entidade, registro, 'delete');
}

export async function agendarConsulta(dados: DadosConsulta, usuarioId: string, anterior?: Local<Consulta>) {
  const pet = await obterRegistro('pets', dados.petId);
  const vet = await obterRegistro('veterinarios', dados.veterinarioId);
  if (!pet || pet.excluidoEm || pet.syncOperacao === 'delete' || !vet || !vet.ativo || vet.excluidoEm || vet.syncOperacao === 'delete') {
    throw new Error('Selecione um pet e um veterinário ativos.');
  }
  if (!dados.motivo.trim() || dados.motivo.trim().length > 500) throw new Error('Informe o motivo, com até 500 caracteres.');
  const inicio = Date.parse(dados.dataHora);
  const fim = inicio + dados.duracaoMinutos * 60_000;
  const agenda = await listarRegistros('consultas');
  if (agenda.some((outra) => {
    if (outra.id === anterior?.id || outra.veterinarioId !== dados.veterinarioId ||
      outra.status !== 'AGENDADA' || outra.syncStatus === 'erro') return false;
    const outroInicio = Date.parse(outra.dataHora);
    return outroInicio < fim && outroInicio + outra.duracaoMinutos * 60_000 > inicio;
  })) {
    throw new Error('O veterinário já tem uma consulta neste intervalo. Escolha outro horário.');
  }
  const consulta: Consulta = {
    ...(anterior ?? novoRegistro()),
    ...dados,
    motivo: dados.motivo.trim(),
    pet: { id: pet.id, nome: pet.nome },
    veterinario: { id: vet.id, nome: vet.nome },
    criadoPorId: usuarioId,
    status: 'AGENDADA', diagnostico: null, tratamento: null, motivoCancelamento: null,
    atualizadoEm: new Date().toISOString(),
  };
  if (anterior && (anterior.syncStatus !== 'erro' || anterior.syncOperacao !== 'upsert')) {
    throw new Error('Somente agendamentos recusados podem ser corrigidos aqui.');
  }
  await salvarOperacao('consultas', consulta, 'upsert');
  return consulta.id;
}

export async function encerrarConsulta(consulta: Local<Consulta>, acao:
  { tipo: 'cancelar'; motivoCancelamento: string } | { tipo: 'realizar'; diagnostico: string; tratamento: string }) {
  const { tipo, ...campos } = acao;
  if (consulta.syncStatus === 'pendente' || (
    consulta.status !== 'AGENDADA' && !(consulta.syncStatus === 'erro' && consulta.syncOperacao === tipo)
  )) {
    throw new Error('Esta consulta não está disponível para encerramento.');
  }
  const atualizados = Object.fromEntries(Object.entries(campos).map(([chave, texto]) => [chave, texto.trim()]));
  if (Object.values(atualizados).some((texto) => !texto)) throw new Error('Preencha todos os campos obrigatórios.');
  await salvarOperacao('consultas', {
    ...consulta, ...atualizados, status: tipo === 'cancelar' ? 'CANCELADA' : 'REALIZADA',
    atualizadoEm: new Date().toISOString(),
  }, tipo);
}

export async function recuperarRegistro<T extends Exclude<Entidade, 'historico'>>(entidade: T, registro: Local<EntidadesClinica[T]>) {
  const original = await requisicao<EntidadesClinica[T]>(`/${entidade}/${registro.id}`);
  await confirmarOperacao(entidade, registro, original);
}

export async function vincularVeterinario(veterinario: Veterinario, email: string) {
  const recebido = await requisicao<Veterinario>(`/veterinarios/${veterinario.id}/vinculo`, {
    metodo: 'PUT', corpo: { email: email.trim(), crmv: veterinario.crmv },
  });
  await receberRegistros('veterinarios', [recebido]);
}
