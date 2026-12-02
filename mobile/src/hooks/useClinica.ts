import { useEffect, useState } from 'react';
import { useSincronizacao } from '@/contexts/SyncContext';
import { listarRegistros } from '@/repositories/clinicaRepository';
import type { Entidade, EntidadesClinica, Local } from '@/types/clinica';
import { mensagemDeErro } from '@/services/api';

export function useRegistrosClinica<T extends Entidade>(entidade: T) {
  const { versaoDados } = useSincronizacao();
  const [registros, setRegistros] = useState<Local<EntidadesClinica[T]>[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let montado = true;
    void listarRegistros(entidade).then((dados) => {
      if (montado) {
        setRegistros(dados);
        setErro(null);
      }
    }).catch((falha) => {
      if (montado) setErro(mensagemDeErro(falha));
    }).finally(() => {
      if (montado) setCarregando(false);
    });
    return () => { montado = false; };
  }, [entidade, versaoDados]);

  return { registros, carregando, erro };
}
