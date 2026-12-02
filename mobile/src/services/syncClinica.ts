import type { Entidade, EntidadesClinica, Local, Pet, Veterinario, Consulta } from '@/types/clinica';
import type { Usuario } from '@/types/usuario';
import * as repositorio from '@/repositories/clinicaRepository';
import { obterMetadado, salvarMetadado } from '@/repositories/syncMetadadosRepository';
import { buscarTutorPorId } from '@/repositories/tutorRepository';
import { ApiError, requisicao } from './api';
import type { ResultadoSincronizacao } from './syncService';

const caminho: Record<Entidade, string> = {
  pets: '/pets', veterinarios: '/veterinarios', consultas: '/consultas', historico: '/pets/historico',
};

function corpoPet(pet: Pet) {
  const { tutorId, nome, especie, raca, sexo, dataNascimento, peso, fotoUri, observacoes } = pet;
  return { tutorId, nome, especie, raca, sexo, dataNascimento: dataNascimento?.slice(0, 10), peso, fotoUri, observacoes };
}

function corpoVeterinario(veterinario: Veterinario) {
  const { nome, crmv, especialidade, telefone, email, ativo } = veterinario;
  return { nome, crmv, especialidade, telefone, email, ativo };
}

function corpoConsulta(consulta: Consulta) {
  const { petId, veterinarioId, dataHora, duracaoMinutos, motivo } = consulta;
  return { petId, veterinarioId, dataHora, duracaoMinutos, motivo };
}

async function dependeDeEnvio(entidade: Entidade, registro: Local<EntidadesClinica[Entidade]>) {
  if (entidade === 'pets') {
    const tutor = await buscarTutorPorId((registro as Pet).tutorId);
    return tutor?.syncStatus === 'pendente';
  }
  if (entidade === 'consultas' && registro.syncOperacao === 'upsert') {
    const consulta = registro as Consulta;
    const pet = await repositorio.obterRegistro('pets', consulta.petId);
    const vet = await repositorio.obterRegistro('veterinarios', consulta.veterinarioId);
    return pet?.syncStatus === 'pendente' || vet?.syncStatus === 'pendente';
  }
  return false;
}

async function enviarRegistro(entidade: Entidade, registro: Local<EntidadesClinica[Entidade]>) {
  const url = `${caminho[entidade]}/${registro.id}`;
  if (registro.syncOperacao === 'delete') {
    try {
      await requisicao(url, { metodo: 'DELETE' });
    } catch (erro) {
      if (!(erro instanceof ApiError) || erro.status !== 404) throw erro;
    }
    return undefined;
  }
  const consulta = registro as Consulta;
  if (registro.syncOperacao === 'cancelar') {
    return requisicao<Consulta>(`${url}/cancelar`, {
      metodo: 'PUT', corpo: { motivoCancelamento: consulta.motivoCancelamento },
    });
  }
  if (registro.syncOperacao === 'realizar') {
    return requisicao<Consulta>(`${url}/realizar`, {
      metodo: 'PUT', corpo: { diagnostico: consulta.diagnostico, tratamento: consulta.tratamento },
    });
  }
  const corpo = entidade === 'pets' ? corpoPet(registro as Pet)
    : entidade === 'veterinarios' ? corpoVeterinario(registro as Veterinario) : corpoConsulta(consulta);
  return requisicao<EntidadesClinica[Entidade]>(url, { metodo: 'PUT', corpo });
}

export async function enviarClinica(usuario: Usuario, resultado: ResultadoSincronizacao) {
  const ordem: Entidade[] = ['veterinarios', 'pets', 'consultas', 'pets', 'veterinarios'];
  for (const [passo, entidade] of ordem.entries()) {
    for (const registro of await repositorio.listarOperacoes(entidade)) {
      const operacao = registro.syncOperacao;
      if ((passo >= 3) !== (operacao === 'delete')) continue;
      if ((usuario.perfil === 'VETERINARIO') !== (operacao === 'realizar')) continue;
      if (operacao !== 'delete' && await dependeDeEnvio(entidade, registro)) continue;
      try {
        const recebido = await enviarRegistro(entidade, registro);
        await repositorio.confirmarOperacao(entidade, registro, recebido);
        resultado.enviados++;
      } catch (erro) {
        if (!(erro instanceof ApiError) || erro.status === 401) throw erro;
        if (erro.status >= 500 || erro.status === 429) continue;
        const mensagem = [erro.message, ...erro.detalhes.map((detalhe) => detalhe.mensagem)].join(' ');
        await repositorio.marcarRecusa(entidade, registro, mensagem);
        resultado.recusados.push({
          id: registro.id,
          nome: 'nome' in registro ? registro.nome : registro.pet.nome,
          operacao,
          mensagem,
        });
      }
    }
  }
}

export async function receberClinica(usuario: Usuario, resultado: ResultadoSincronizacao) {
  const entidades: Entidade[] = ['pets', 'veterinarios', 'consultas', 'historico'];
  for (const entidade of entidades) {
    const chave = `ultima-sincronizacao-${entidade}`;
    let anterior = await obterMetadado(chave);
    const chaveVinculo = 'veterinario-da-agenda';
    let vinculo: string | null = null;
    if (entidade === 'consultas' && usuario.perfil === 'VETERINARIO') {
      const profissionais = await repositorio.listarRegistros('veterinarios');
      vinculo = profissionais.find((vet) => vet.usuarioId === usuario.id)?.id ?? null;
      if (vinculo !== await obterMetadado(chaveVinculo)) anterior = null;
    }
    // Reconsulta uma pequena janela para abarcar gravações concorrentes com a resposta.
    const desde = new Date(Math.max(0, (anterior ? Date.parse(anterior) : 0) - 10_000)).toISOString();
    const resposta = await requisicao<{ dados: EntidadesClinica[Entidade][]; servidorEm: string }>(
      `${caminho[entidade]}?atualizadosDesde=${encodeURIComponent(desde)}`,
    );
    await repositorio.receberRegistros(entidade, resposta.dados);
    await salvarMetadado(chave, resposta.servidorEm);
    if (vinculo) await salvarMetadado(chaveVinculo, vinculo);
    resultado.recebidos += resposta.dados.length;
  }
}
