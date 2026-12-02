/// <reference types="node" />

import { randomUUID } from 'node:crypto';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DadosPet } from '@/types/clinica';
import type { DadosTutor } from '@/types/tutor';
import type { Usuario } from '@/types/usuario';

const estado = vi.hoisted(() => ({
  online: true,
  dados: new Map<string, unknown>(),
  pedidos: [] as string[],
  recusarHorario: false,
  sessaoExpirada: false,
  perderRespostaPara: '',
}));

vi.mock('@react-native-community/netinfo', () => ({
  default: { fetch: async () => ({ isConnected: estado.online }) },
}));
vi.mock('expo-crypto', async () => ({ randomUUID: (await import('node:crypto')).randomUUID }));
vi.mock('expo-secure-store', () => ({
  getItemAsync: async () => null,
  setItemAsync: async () => {},
}));
vi.mock('expo-sqlite', () => {
  const bancos = new Map<string, ReturnType<typeof abrir>>();
  function abrir() {
    const banco = new DatabaseSync(':memory:');
    function argumentos(valores: unknown[]) {
      if (Array.isArray(valores[0])) return valores[0] as SQLInputValue[];
      return valores as SQLInputValue[];
    }
    const conexao = {
      execAsync: async (sql: string) => { banco.exec(sql); },
      getFirstAsync: async (sql: string, ...params: unknown[]) => banco.prepare(sql).get(...argumentos(params)) ?? null,
      getAllAsync: async (sql: string, ...params: unknown[]) => banco.prepare(sql).all(...argumentos(params)),
      runAsync: async (sql: string, ...params: unknown[]) => {
        const instrucao = banco.prepare(sql);
        if (params[0] && !Array.isArray(params[0]) && typeof params[0] === 'object') {
          return instrucao.run(params[0] as Record<string, SQLInputValue>);
        }
        return instrucao.run(...argumentos(params));
      },
      withTransactionAsync: async (operacao: () => Promise<void>) => {
        banco.exec('BEGIN');
        try { await operacao(); banco.exec('COMMIT'); } catch (erro) { banco.exec('ROLLBACK'); throw erro; }
      },
      withExclusiveTransactionAsync: async (operacao: (db: unknown) => Promise<void>) =>
        conexao.withTransactionAsync(() => operacao(conexao)),
      closeAsync: async () => {},
    };
    return conexao;
  }
  return {
    openDatabaseAsync: async (nome: string) => {
      if (!bancos.has(nome)) bancos.set(nome, abrir());
      return bancos.get(nome);
    },
    backupDatabaseAsync: async () => {},
  };
});

vi.mock('@/services/api', async (original) => {
  const api = await original<typeof import('@/services/api')>();
  const requisicao = async (caminho: string, opcoes?: { metodo?: string; corpo?: Record<string, unknown> }) => {
    const [rota] = caminho.split('?');
    const metodo = opcoes?.metodo ?? 'GET';
    estado.pedidos.push(`${metodo} ${rota}`);
    if (!estado.online) throw new api.ErroDeRede();
    if (estado.sessaoExpirada) throw new api.ApiError(401, 'NAO_AUTENTICADO', 'Sessão expirada.');
    const agora = new Date().toISOString();
    if (metodo === 'GET') {
      return {
        dados: [...estado.dados.entries()].filter(([chave]) => chave.startsWith(`${rota}/`)).map(([, valor]) => valor),
        servidorEm: agora,
      };
    }
    if (metodo === 'DELETE') {
      const registro = estado.dados.get(rota) as Record<string, unknown>;
      if (!registro) throw new api.ApiError(404, 'NAO_ENCONTRADO', 'Não encontrado.');
      estado.dados.set(rota, { ...registro, excluidoEm: agora, atualizadoEm: agora });
      return undefined;
    }
    if (rota.startsWith('/consultas/') && estado.recusarHorario) {
      throw new api.ApiError(409, 'HORARIO_OCUPADO', 'Escolha outro horário.');
    }
    const [, entidade, id] = rota.split('/');
    const dados: Record<string, unknown> = { id, ...opcoes?.corpo, criadoEm: agora, atualizadoEm: agora, excluidoEm: null };
    if (entidade === 'pets' && !estado.dados.has(`/tutores/${dados.tutorId}`)) throw new Error('Tutor ainda não enviado.');
    if (entidade === 'consultas') {
      if (!estado.dados.has(`/pets/${dados.petId}`) || !estado.dados.has(`/veterinarios/${dados.veterinarioId}`)) {
        throw new Error('Vínculos ainda não enviados.');
      }
      Object.assign(dados, {
        status: 'AGENDADA', pet: { id: dados.petId, nome: 'Mia' }, veterinario: { id: dados.veterinarioId, nome: 'Rafael' },
      });
    }
    estado.dados.set(rota, dados);
    if (estado.perderRespostaPara === rota) {
      estado.perderRespostaPara = '';
      throw new api.ErroDeRede();
    }
    return dados;
  };
  return { ...api, requisicao };
});

import { definirContaDoBanco, obterBanco } from '@/database/banco';
import { listarRegistros, obterRegistro, receberRegistros } from '@/repositories/clinicaRepository';
import { buscarTutorPorId, salvarTutor } from '@/repositories/tutorRepository';
import { agendarConsulta, excluirRegistro, salvarPet, salvarVeterinario } from '@/services/clinicaService';
import { obterResumoSincronizacao, sincronizarDados } from '@/services/syncService';
import { ErroDeRede } from '@/services/api';

const conta = (): Usuario => ({ id: randomUUID(), perfil: 'RECEPCAO', nome: 'Recepção', email: 'teste@example.com' });
const tutor: DadosTutor = {
  nome: 'Ana Martins', cpf: '52998224725', telefone: '62999999999', cep: null, email: null,
  logradouro: null, numero: null, complemento: null, bairro: null, cidade: null, uf: null,
};
const foto = 'data:image/jpeg;base64,/9j/2Q==';
let usuario: Usuario;

async function criarPetLocal(tutorId: string) {
  const pet: DadosPet = {
    tutorId, nome: 'Mia', especie: 'GATO', raca: null, sexo: 'F',
    dataNascimento: null, peso: 4, fotoUri: foto, observacoes: null,
  };
  return salvarPet(pet);
}

async function criarAgendaLocal() {
  const tutorId = await salvarTutor(tutor);
  const petId = await criarPetLocal(tutorId);
  const veterinarioId = await salvarVeterinario({
    nome: 'Rafael', crmv: 'GO-12345', ativo: true, email: null, telefone: null, especialidade: null,
  });
  const consulta = { petId, veterinarioId, dataHora: '2099-02-02T13:00:00.000Z', duracaoMinutos: 30, motivo: 'Retorno' };
  const consultaId = await agendarConsulta(consulta, usuario.id);
  return { tutorId, petId, veterinarioId, consultaId, consulta };
}

beforeEach(() => {
  usuario = conta();
  estado.online = true;
  estado.recusarHorario = false;
  estado.sessaoExpirada = false;
  estado.perderRespostaPara = '';
  estado.pedidos.length = 0;
  estado.dados.clear();
  definirContaDoBanco(usuario.id);
});

afterEach(() => definirContaDoBanco(null));

describe('SQLite e sincronização no cliente', () => {
  it('migra o SQLite e persiste tutor, foto e agenda offline, com envio na ordem dos vínculos', async () => {
    const banco = await obterBanco();
    expect(await banco.getFirstAsync('PRAGMA user_version')).toMatchObject({ user_version: 2 });
    estado.online = false;
    const { tutorId, petId, veterinarioId, consultaId } = await criarAgendaLocal();
    expect(await obterResumoSincronizacao()).toMatchObject({ pendentes: 4 });
    await expect(sincronizarDados(usuario)).rejects.toBeInstanceOf(ErroDeRede);
    expect(await obterRegistro('pets', petId)).toMatchObject({ fotoUri: foto, syncStatus: 'pendente' });
    estado.online = true;
    expect(await sincronizarDados(usuario)).toMatchObject({ enviados: 4 });
    expect(estado.pedidos.filter((pedido) => pedido.startsWith('PUT'))).toEqual([
      `PUT /tutores/${tutorId}`, `PUT /veterinarios/${veterinarioId}`, `PUT /pets/${petId}`, `PUT /consultas/${consultaId}`,
    ]);
    expect(await obterResumoSincronizacao()).toMatchObject({ pendentes: 0, comErro: 0 });
    expect(await sincronizarDados(usuario)).toMatchObject({ enviados: 0 });
  });

  it('retém o agendamento rejeitado e permite corrigir o horário usando o mesmo UUID', async () => {
    const { consultaId, consulta } = await criarAgendaLocal();
    estado.recusarHorario = true;
    await sincronizarDados(usuario);
    const recusada = (await obterRegistro('consultas', consultaId))!;
    expect(recusada).toMatchObject({ syncStatus: 'erro', syncErro: 'Escolha outro horário.', motivo: 'Retorno' });
    estado.recusarHorario = false;
    await agendarConsulta({ ...consulta, dataHora: '2099-02-02T14:00:00.000Z' }, usuario.id, recusada);
    await sincronizarDados(usuario);
    expect(await obterRegistro('consultas', consultaId)).toMatchObject({ id: consultaId, syncStatus: 'sincronizado' });
    expect([...estado.dados.keys()].filter((chave) => chave.startsWith('/consultas/'))).toHaveLength(1);
  });

  it('mantém alterações após 401 e separa os dados quando muda a conta no aparelho', async () => {
    const id = await salvarTutor(tutor);
    estado.sessaoExpirada = true;
    await expect(sincronizarDados(usuario)).rejects.toMatchObject({ status: 401 });
    expect(await buscarTutorPorId(id)).toMatchObject({ syncStatus: 'pendente' });
    definirContaDoBanco(conta().id);
    expect(await buscarTutorPorId(id)).toBeNull();
    expect(await listarRegistros('consultas')).toEqual([]);
    definirContaDoBanco(usuario.id);
    estado.sessaoExpirada = false;
    expect(await sincronizarDados(usuario)).toMatchObject({ enviados: 1 });
  });

  it('atualiza um banco da primeira versão preservando tutores e alterações pendentes', async () => {
    const id = await salvarTutor(tutor);
    const banco = await obterBanco();
    await banco.execAsync('DROP TABLE registros_clinica; PRAGMA user_version = 1;');
    definirContaDoBanco(null);
    definirContaDoBanco(usuario.id);
    expect(await (await obterBanco()).getFirstAsync('PRAGMA user_version')).toMatchObject({ user_version: 2 });
    expect(await buscarTutorPorId(id)).toMatchObject({ syncStatus: 'pendente' });
  });

  it('reenvia o mesmo UUID quando a API aceita a consulta e a resposta se perde', async () => {
    const { consultaId } = await criarAgendaLocal();
    estado.perderRespostaPara = `/consultas/${consultaId}`;
    await expect(sincronizarDados(usuario)).rejects.toBeInstanceOf(ErroDeRede);
    expect(await obterRegistro('consultas', consultaId)).toMatchObject({ syncStatus: 'pendente' });
    expect(await sincronizarDados(usuario)).toMatchObject({ enviados: 1 });
    expect(await obterRegistro('consultas', consultaId)).toMatchObject({ syncStatus: 'sincronizado' });
    expect([...estado.dados.keys()].filter((chave) => chave.startsWith('/consultas/'))).toEqual([`/consultas/${consultaId}`]);
  });

  it('preserva registros pendentes e propaga a exclusão para uma segunda conta com o mesmo dado recebido', async () => {
    const { petId } = await criarAgendaLocal();
    await sincronizarDados(usuario);
    const outro = conta();
    definirContaDoBanco(outro.id);
    await sincronizarDados(outro);
    expect(await obterRegistro('pets', petId)).toMatchObject({ fotoUri: foto });
    const descartavelId = await criarPetLocal((await listarRegistros('pets'))[0].tutorId);
    await sincronizarDados(outro);
    const descartavel = (await obterRegistro('pets', descartavelId))!;
    await excluirRegistro('pets', descartavel);
    await sincronizarDados(outro);
    definirContaDoBanco(usuario.id);
    await sincronizarDados(usuario);
    expect(await listarRegistros('pets')).not.toContainEqual(expect.objectContaining({ id: descartavelId }));
    const consulta = (await listarRegistros('consultas'))[0];
    await receberRegistros('historico', [{ ...consulta, status: 'REALIZADA' }]);
    expect(await listarRegistros('historico')).toHaveLength(1);
  });
});
