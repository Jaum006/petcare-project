import { z } from 'zod';

export const uuid = z.uuid('Identificador inválido.');
const nome = z.string().trim().min(1, 'Informe o nome.').max(100);
const textoOpcional = z.string().trim().max(500).nullish().transform((valor) => valor || null);
const emailOpcional = z.email('E-mail inválido.').max(254).nullish().transform((valor) => valor?.toLowerCase() ?? null);
export const especie = z.enum(['CAO', 'GATO', 'OUTRO']);
export const statusConsulta = z.enum(['AGENDADA', 'REALIZADA', 'CANCELADA']);
export const instante = z.iso.datetime({ offset: true });
export const cpfCrmvNormalizado = z.string().trim().toUpperCase().regex(/^[A-Z]{2}-[0-9]{1,12}$/, 'Use o formato GO-12345.');
const fotoJpeg = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

export const filtroSincronizacao = z.object({
  atualizadosDesde: instante.optional(),
  busca: z.string().trim().max(100).optional(),
});

export const petSchema = z.object({
  tutorId: uuid,
  nome,
  especie,
  raca: textoOpcional,
  sexo: z.enum(['M', 'F']),
  dataNascimento: z.iso.date('Informe uma data de nascimento válida.').nullish().transform((valor) => valor ?? null),
  peso: z.number().positive('Informe um peso maior que zero.').nullish().transform((valor) => valor ?? null),
  fotoUri: z.string().max(450_000, 'A foto é grande demais.').regex(fotoJpeg, 'Envie uma foto JPEG válida.')
    .nullish().transform((valor) => valor ?? null),
  observacoes: textoOpcional,
});

export const veterinarioSchema = z.object({
  nome,
  crmv: cpfCrmvNormalizado,
  especialidade: textoOpcional,
  telefone: textoOpcional,
  email: emailOpcional,
  ativo: z.boolean().default(true),
});

export const consultaSchema = z.object({
  petId: uuid,
  veterinarioId: uuid,
  dataHora: instante,
  duracaoMinutos: z.number().int().min(1).max(600).default(30),
  motivo: z.string().trim().min(1, 'Informe o motivo da consulta.').max(500),
});

export const filtroConsultas = filtroSincronizacao.extend({
  status: statusConsulta.optional(),
  veterinarioId: uuid.optional(),
  de: instante.optional(),
  ate: instante.optional(),
}).refine((dados) => !dados.de || !dados.ate || new Date(dados.de) < new Date(dados.ate), {
  path: ['ate'], message: 'O fim do período deve ser posterior ao início.',
});

export const cancelamentoSchema = z.object({
  motivoCancelamento: z.string().trim().min(1, 'Informe o motivo do cancelamento.').max(1000),
});

export const atendimentoSchema = z.object({
  diagnostico: z.string().trim().min(1, 'Informe o diagnóstico.').max(4000),
  tratamento: z.string().trim().min(1, 'Informe o tratamento.').max(4000),
});
