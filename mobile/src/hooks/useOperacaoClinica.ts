import { useRef, useState } from 'react';
import { mensagemDeErro } from '@/services/api';

export function useOperacaoClinica() {
  const emExecucao = useRef(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function executar(operacao: () => Promise<void>) {
    if (emExecucao.current) return;
    emExecucao.current = true;
    setOcupado(true);
    setErro(null);
    try {
      await operacao();
    } catch (falha) {
      setErro(mensagemDeErro(falha));
    } finally {
      emExecucao.current = false;
      setOcupado(false);
    }
  }

  return { ocupado, erro, executar, limparErro: () => setErro(null) };
}
