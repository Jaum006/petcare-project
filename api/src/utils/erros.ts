export type CodigoErro =
  | 'VALIDACAO'
  | 'NAO_AUTENTICADO'
  | 'CREDENCIAIS_INVALIDAS'
  | 'SEM_PERMISSAO'
  | 'NAO_ENCONTRADO'
  | 'EMAIL_DUPLICADO'
  | 'CPF_DUPLICADO'
  | 'ID_DUPLICADO'
  | 'TUTOR_COM_PETS'
  | 'TUTOR_INATIVO'
  | 'PET_INATIVO'
  | 'VETERINARIO_INATIVO'
  | 'CRMV_DUPLICADO'
  | 'VINCULO_INDISPONIVEL'
  | 'REGISTRO_EXCLUIDO'
  | 'CONSULTA_AGENDADA'
  | 'CONSULTA_ENCERRADA'
  | 'HORARIO_OCUPADO'
  | 'TENTE_NOVAMENTE'
  | 'MUITAS_TENTATIVAS'
  | 'ERRO_INTERNO';

export interface DetalheErro {
  campo: string;
  mensagem: string;
}

/**
 * Erro esperado da aplicação (regra de negócio, permissão, recurso inexistente).
 * O middleware de erros converte em resposta HTTP com o status e o código informados.
 */
export class ErroAplicacao extends Error {
  constructor(
    public readonly status: number,
    public readonly codigo: CodigoErro,
    mensagem: string,
    public readonly detalhes: DetalheErro[] = [],
  ) {
    super(mensagem);
    this.name = 'ErroAplicacao';
  }
}
