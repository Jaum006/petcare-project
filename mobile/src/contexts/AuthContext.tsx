import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { definirAoSessaoExpirar } from '@/services/api';
import * as authService from '@/services/authService';
import { aguardarSincronizacao } from '@/services/syncService';
import { definirContaDoBanco } from '@/database/banco';
import type { DadosCadastroUsuario, Usuario } from '@/types/usuario';

interface ValorAutenticacao {
  usuario: Usuario | null;
  /** true enquanto a sessão salva no celular está sendo lida (splash screen visível). */
  carregando: boolean;
  /** Mensagem exibida na tela de login, ex.: sessão expirada. */
  aviso: string | null;
  entrar: (email: string, senha: string) => Promise<void>;
  cadastrar: (dados: DadosCadastroUsuario) => Promise<void>;
  sair: () => Promise<void>;
}

const AuthContext = createContext<ValorAutenticacao | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);
  const [expiraEm, setExpiraEm] = useState<string | undefined>();
  const encerramento = useRef(Promise.resolve());

  // Ao abrir o app, restaura a sessão salva (funciona offline).
  useEffect(() => {
    authService
      .restaurarSessao()
      .then((sessao) => {
        definirContaDoBanco(sessao?.usuario.id ?? null, true);
        setExpiraEm(sessao?.expiraEm);
        setUsuario(sessao?.usuario ?? null);
      })
      .catch(() => setUsuario(null))
      .finally(() => setCarregando(false));
  }, []);

  const encerrarSessao = useCallback(() => {
    setUsuario(null);
    setExpiraEm(undefined);
    const limpeza = authService.sair();
    const finalizacao = Promise.allSettled([aguardarSincronizacao(), limpeza]).then(([, armazenamento]) => {
      definirContaDoBanco(null);
      if (armazenamento.status === 'rejected') throw armazenamento.reason;
    });
    encerramento.current = finalizacao;
    return finalizacao;
  }, []);

  const expirarSessao = useCallback(() => {
    setAviso('Sua sessão expirou. Entre novamente para continuar.');
    void encerrarSessao().catch(() => {});
  }, [encerrarSessao]);

  // Se a API responder 401 (token expirado ou inválido), encerra a sessão.
  useEffect(() => {
    definirAoSessaoExpirar(expirarSessao);
    return () => definirAoSessaoExpirar(null);
  }, [expirarSessao]);

  useEffect(() => {
    if (!expiraEm) return;
    const limite = Date.parse(expiraEm);
    const timer = setTimeout(expirarSessao, Math.max(0, limite - Date.now()));
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active' && limite <= Date.now()) expirarSessao();
    });
    return () => { clearTimeout(timer); assinatura.remove(); };
  }, [expiraEm, expirarSessao]);

  const entrar = useCallback(async (email: string, senha: string) => {
    await encerramento.current.catch(() => {});
    const sessao = await authService.entrar(email, senha);
    definirContaDoBanco(sessao.usuario.id);
    setExpiraEm(sessao.expiraEm);
    setAviso(null);
    setUsuario(sessao.usuario);
  }, []);

  const cadastrar = useCallback(async (dados: DadosCadastroUsuario) => {
    await authService.cadastrar(dados);
  }, []);

  const sair = useCallback(async () => {
    await encerrarSessao();
    setAviso(null);
  }, [encerrarSessao]);

  const valor = useMemo(
    () => ({ usuario, carregando, aviso, entrar, cadastrar, sair }),
    [usuario, carregando, aviso, entrar, cadastrar, sair],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): ValorAutenticacao {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error('useAuth deve ser usado dentro de <AuthProvider>.');
  }
  return contexto;
}
