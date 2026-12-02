import { backupDatabaseAsync, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';

import { executarMigracoes } from './migracoes';

const CHAVE_DONO_LEGADO = 'petcare.banco-legado.dono';
let escopo: { id: string; restauracao: boolean } | null = null;
let conexao: Promise<SQLiteDatabase> | null = null;

export function definirContaDoBanco(id: string | null, restauracao = false) {
  if (escopo?.id === id) return;
  const anterior = conexao;
  escopo = id ? { id, restauracao } : null;
  conexao = null;
  anterior?.then((banco) => banco.closeAsync()).catch(() => {});
}

async function atualizarBancoLegado(banco: SQLiteDatabase, id: string): Promise<void> {
  const dono = await SecureStore.getItemAsync(CHAVE_DONO_LEGADO);
  if (dono && dono !== id) return;
  const destino = await banco.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (destino?.user_version) return;
  const legado = await openDatabaseAsync('petcare.db');
  try {
    const versao = await legado.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    if (versao?.user_version) {
      await SecureStore.setItemAsync(CHAVE_DONO_LEGADO, id);
      await backupDatabaseAsync({ sourceDatabase: legado, destDatabase: banco });
    }
  } finally {
    await legado.closeAsync();
  }
}

async function abrirBanco({ id, restauracao }: NonNullable<typeof escopo>): Promise<SQLiteDatabase> {
  const banco = await openDatabaseAsync(`petcare-${id}.db`);
  try {
    if (restauracao) await atualizarBancoLegado(banco, id);
    await executarMigracoes(banco);
    return banco;
  } catch (erro) {
    await banco.closeAsync();
    throw erro;
  }
}

/**
 * Devolve a conexão com o SQLite local. O banco é aberto (e migrado) só na primeira
 * chamada; as chamadas seguintes reutilizam a mesma conexão.
 */
export function obterBanco(): Promise<SQLiteDatabase> {
  const conta = escopo;
  if (!conta) return Promise.reject(new Error('Entre para acessar os dados deste aparelho.'));
  if (!conexao) {
    conexao = abrirBanco(conta).catch((erro) => {
      if (escopo === conta) conexao = null;
      throw erro;
    });
  }
  return conexao;
}
