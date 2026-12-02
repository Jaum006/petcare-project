import type { SyncStatus } from './tutor';

export const ESPECIES = { CAO: 'Cão', GATO: 'Gato', OUTRO: 'Outro' } as const;
export const SEXOS = { M: 'Macho', F: 'Fêmea' } as const;
export const STATUS_CONSULTA = { AGENDADA: 'Agendada', REALIZADA: 'Realizada', CANCELADA: 'Cancelada' } as const;

interface RegistroClinica {
  id: string;
  criadoEm: string;
  atualizadoEm: string;
  excluidoEm: string | null;
}

export interface DadosPet {
  tutorId: string;
  nome: string;
  especie: keyof typeof ESPECIES;
  raca: string | null;
  sexo: keyof typeof SEXOS;
  dataNascimento: string | null;
  peso: number | null;
  fotoUri: string | null;
  observacoes: string | null;
}
export type Pet = RegistroClinica & DadosPet;

export interface DadosVeterinario {
  nome: string;
  crmv: string;
  especialidade: string | null;
  telefone: string | null;
  email: string | null;
  ativo: boolean;
}
export type Veterinario = RegistroClinica & DadosVeterinario & { usuarioId: string | null };

export interface DadosConsulta {
  petId: string;
  veterinarioId: string;
  dataHora: string;
  duracaoMinutos: number;
  motivo: string;
}
export type Referencia = { id: string; nome: string };
export type Consulta = RegistroClinica & DadosConsulta & {
  pet: Referencia;
  veterinario: Referencia;
  criadoPorId: string;
  status: keyof typeof STATUS_CONSULTA;
  diagnostico: string | null;
  tratamento: string | null;
  motivoCancelamento: string | null;
};

export interface EntidadesClinica {
  pets: Pet;
  veterinarios: Veterinario;
  consultas: Consulta;
  historico: Consulta;
}
export type Entidade = keyof EntidadesClinica;
export type OperacaoClinica = 'upsert' | 'delete' | 'cancelar' | 'realizar';
export interface EstadoLocal {
  syncStatus: SyncStatus;
  syncErro: string | null;
  syncOperacao: OperacaoClinica | null;
  revisao: string | null;
}
export type Local<T extends RegistroClinica> = T & EstadoLocal;
