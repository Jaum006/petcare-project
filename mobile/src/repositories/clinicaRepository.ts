import { randomUUID } from 'expo-crypto';
import { obterBanco } from '@/database/banco';
import type { Entidade, EntidadesClinica, Local, OperacaoClinica } from '@/types/clinica';
import type { SyncStatus } from '@/types/tutor';

interface Linha {
  id: string;
  dados: string;
  sync_status: SyncStatus;
  sync_erro: string | null;
  sync_operacao: OperacaoClinica | null;
  revisao: string | null;
}

function paraLocal<T extends Entidade>(linha: Linha): Local<EntidadesClinica[T]> {
  return {
    ...JSON.parse(linha.dados) as EntidadesClinica[T],
    syncStatus: linha.sync_status,
    syncErro: linha.sync_erro,
    syncOperacao: linha.sync_operacao,
    revisao: linha.revisao,
  };
}

export async function listarRegistros<T extends Entidade>(entidade: T): Promise<Local<EntidadesClinica[T]>[]> {
  const banco = await obterBanco();
  const linhas = await banco.getAllAsync<Linha>(
    'SELECT * FROM registros_clinica WHERE entidade = ? AND excluido = 0',
    [entidade],
  );
  return linhas.map((linha) => paraLocal<T>(linha));
}

export async function obterRegistro<T extends Entidade>(entidade: T, id: string): Promise<Local<EntidadesClinica[T]> | null> {
  const banco = await obterBanco();
  const linha = await banco.getFirstAsync<Linha>('SELECT * FROM registros_clinica WHERE entidade = ? AND id = ?', [entidade, id]);
  return linha && paraLocal<T>(linha);
}

export async function listarOperacoes<T extends Entidade>(entidade: T): Promise<Local<EntidadesClinica[T]>[]> {
  const banco = await obterBanco();
  const linhas = await banco.getAllAsync<Linha>(
    "SELECT * FROM registros_clinica WHERE entidade = ? AND sync_status = 'pendente' ORDER BY ordem",
    [entidade],
  );
  return linhas.map((linha) => paraLocal<T>(linha));
}

export async function salvarOperacao<T extends Entidade>(entidade: T, registro: EntidadesClinica[T], operacao: OperacaoClinica) {
  const banco = await obterBanco();
  const anterior = await obterRegistro(entidade, registro.id);
  const { syncStatus: _status, syncOperacao: _op, syncErro: _erro, revisao: _revisao, ...dados } =
    registro as Local<EntidadesClinica[T]>;
  if ('revisao' in registro && anterior?.revisao !== registro.revisao) {
    throw new Error('O registro mudou durante a edição. Abra-o novamente.');
  }
  const escrita = await banco.runAsync(
    `INSERT INTO registros_clinica (entidade, id, dados, excluido, sync_status, sync_operacao, revisao, ordem)
     VALUES (?, ?, ?, ?, 'pendente', ?, ?, ?)
     ON CONFLICT (entidade, id) DO UPDATE SET
       dados = excluded.dados, excluido = excluded.excluido, sync_status = 'pendente',
       sync_operacao = excluded.sync_operacao, sync_erro = NULL, revisao = excluded.revisao, ordem = excluded.ordem
     WHERE registros_clinica.revisao IS ?`,
    [entidade, registro.id, JSON.stringify(dados), operacao === 'delete' ? 1 : 0, operacao, randomUUID(), Date.now(), anterior?.revisao ?? null],
  );
  if (Number(escrita.changes) !== 1) throw new Error('O registro mudou durante a edição. Abra-o novamente.');
}

export async function marcarRecusa(entidade: Entidade, registro: EstadoFila, mensagem: string) {
  const banco = await obterBanco();
  await banco.runAsync(
    `UPDATE registros_clinica SET sync_status = 'erro', sync_erro = ?, excluido = 0
     WHERE entidade = ? AND id = ? AND revisao = ?`,
    [mensagem, entidade, registro.id, registro.revisao],
  );
}

type EstadoFila = { id: string; revisao: string | null };

export async function confirmarOperacao<T extends Entidade>(
  entidade: T, enviado: EstadoFila, recebido?: EntidadesClinica[T],
) {
  const banco = await obterBanco();
  if (!recebido) {
    await banco.runAsync('DELETE FROM registros_clinica WHERE entidade = ? AND id = ? AND revisao = ?', [
      entidade, enviado.id, enviado.revisao,
    ]);
    return;
  }
  await banco.runAsync(
    `UPDATE registros_clinica SET dados = ?, excluido = ?, sync_status = 'sincronizado',
       sync_operacao = NULL, sync_erro = NULL, revisao = NULL
     WHERE entidade = ? AND id = ? AND revisao = ?`,
    [JSON.stringify(recebido), recebido.excluidoEm ? 1 : 0, entidade, enviado.id, enviado.revisao],
  );
}

export async function receberRegistros<T extends Entidade>(entidade: T, registros: EntidadesClinica[T][]) {
  const banco = await obterBanco();
  await banco.withExclusiveTransactionAsync(async (tx) => {
    for (const registro of registros) {
      await tx.runAsync(
        `INSERT INTO registros_clinica (entidade, id, dados, excluido, sync_status)
         VALUES (?, ?, ?, ?, 'sincronizado')
         ON CONFLICT (entidade, id) DO UPDATE SET dados = excluded.dados, excluido = excluded.excluido
         WHERE registros_clinica.sync_status = 'sincronizado'`,
        [entidade, registro.id, JSON.stringify(registro), registro.excluidoEm ? 1 : 0],
      );
    }
  });
}

export async function contarOperacoes(status: SyncStatus): Promise<number> {
  const banco = await obterBanco();
  const contagem = await banco.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM registros_clinica WHERE sync_status = ?', [status],
  );
  return contagem?.total ?? 0;
}
