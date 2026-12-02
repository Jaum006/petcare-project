import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { CampoTexto } from '@/components/CampoTexto';
import { Carregando } from '@/components/Carregando';
import { Cartao } from '@/components/Cartao';
import { LinhaInfo } from '@/components/LinhaInfo';
import { LinhaClinica, SelecaoClinica, StatusLocal, TelaClinica, TextoClinica, TituloClinica } from '@/components/ClinicaUI';
import { useAuth } from '@/contexts/AuthContext';
import { useSincronizacao } from '@/contexts/SyncContext';
import { useRegistrosClinica } from '@/hooks/useClinica';
import { useOperacaoClinica } from '@/hooks/useOperacaoClinica';
import { agendarConsulta, encerrarConsulta, recuperarRegistro } from '@/services/clinicaService';
import { espacamento } from '@/theme';
import { STATUS_CONSULTA, type Consulta, type Local } from '@/types/clinica';
import { dataDeFormulario, dataEmPortugues, diaNaClinica, formatarDataHoraClinica, horaNaClinica, horarioAgenda } from '@/utils/agenda';

const statusOpcoes = [
  { valor: 'AGENDADA', rotulo: STATUS_CONSULTA.AGENDADA },
  { valor: 'REALIZADA', rotulo: STATUS_CONSULTA.REALIZADA },
  { valor: 'CANCELADA', rotulo: STATUS_CONSULTA.CANCELADA },
] as const;

function FormularioAgenda({ registro, usuarioId, aoSalvar, aoVoltar }: {
  registro?: Local<Consulta>; usuarioId: string; aoSalvar: (id: string) => void; aoVoltar: () => void;
}) {
  const { registros: pets } = useRegistrosClinica('pets');
  const { registros: veterinarios } = useRegistrosClinica('veterinarios');
  const [petId, setPetId] = useState(registro?.petId ?? '');
  const [veterinarioId, setVeterinarioId] = useState(registro?.veterinarioId ?? '');
  const [dia, setDia] = useState(dataEmPortugues(diaNaClinica(registro?.dataHora)));
  const [hora, setHora] = useState(registro ? horaNaClinica(registro.dataHora) : '');
  const [duracao, setDuracao] = useState(String(registro?.duracaoMinutos ?? 30));
  const [motivo, setMotivo] = useState(registro?.motivo ?? '');
  const { ocupado, erro, executar } = useOperacaoClinica();

  function salvar() {
    void executar(async () => {
      const duracaoMinutos = Number(duracao);
      const dataHora = horarioAgenda(dia, hora.trim(), duracaoMinutos);
      aoSalvar(await agendarConsulta({ petId, veterinarioId, dataHora, duracaoMinutos, motivo }, usuarioId, registro));
    });
  }

  return (
    <TelaClinica>
      <TituloClinica>{registro ? 'Corrigir agendamento' : 'Agendar consulta'}</TituloClinica>
      {registro && <StatusLocal registro={registro} />}
      <SelecaoClinica rotulo="Pet" valor={petId} aoAlterar={setPetId} busca
        opcoes={pets.map((pet) => ({ valor: pet.id, rotulo: pet.nome }))} />
      <SelecaoClinica rotulo="Veterinário" valor={veterinarioId} aoAlterar={setVeterinarioId} busca
        opcoes={veterinarios.filter((vet) => vet.ativo).map((vet) => ({ valor: vet.id, rotulo: vet.nome }))} />
      <CampoTexto rotulo="Data" valor={dia} aoAlterar={setDia} placeholder="DD/MM/AAAA" maxLength={10} obrigatorio />
      <CampoTexto rotulo="Horário" valor={hora} aoAlterar={setHora} placeholder="HH:MM" maxLength={5}
        dica="Horário de Goiânia. Atendimento de segunda a sábado, das 08h às 18h." obrigatorio />
      <CampoTexto rotulo="Duração em minutos" valor={duracao} aoAlterar={setDuracao} keyboardType="number-pad" maxLength={3} obrigatorio />
      <CampoTexto rotulo="Motivo da consulta" valor={motivo} aoAlterar={setMotivo} multiline maxLength={500} obrigatorio />
      {!!erro && <Aviso tipo="erro" mensagem={erro} />}
      <Botao titulo="Salvar agendamento" icone="checkmark" carregando={ocupado}
        desabilitado={!petId || !veterinarioId} aoPressionar={salvar} />
      <Botao titulo="Voltar" variante="secundario" aoPressionar={aoVoltar} />
    </TelaClinica>
  );
}

function FormularioEncerramento({ consulta, tipo, aoSalvar, aoVoltar }: {
  consulta: Local<Consulta>;
  tipo: 'cancelar' | 'realizar';
  aoSalvar: () => void;
  aoVoltar: () => void;
}) {
  const [motivoCancelamento, setMotivo] = useState(consulta.motivoCancelamento ?? '');
  const [diagnostico, setDiagnostico] = useState(consulta.diagnostico ?? '');
  const [tratamento, setTratamento] = useState(consulta.tratamento ?? '');
  const { ocupado, erro, executar } = useOperacaoClinica();

  return (
    <TelaClinica>
      <TituloClinica>{tipo === 'cancelar' ? 'Cancelar consulta' : 'Registrar atendimento'}</TituloClinica>
      <TextoClinica>{consulta.pet.nome} · {formatarDataHoraClinica(consulta.dataHora)}</TextoClinica>
      {tipo === 'cancelar' ? (
        <CampoTexto rotulo="Motivo do cancelamento" valor={motivoCancelamento} aoAlterar={setMotivo} multiline maxLength={1000} obrigatorio />
      ) : <>
        <CampoTexto rotulo="Diagnóstico" valor={diagnostico} aoAlterar={setDiagnostico} multiline maxLength={4000} obrigatorio />
        <CampoTexto rotulo="Tratamento" valor={tratamento} aoAlterar={setTratamento} multiline maxLength={4000} obrigatorio />
      </>}
      {!!erro && <Aviso tipo="erro" mensagem={erro} />}
      <Botao titulo={tipo === 'cancelar' ? 'Confirmar cancelamento' : 'Salvar atendimento'}
        variante={tipo === 'cancelar' ? 'perigo' : 'primario'} carregando={ocupado}
        aoPressionar={() => { void executar(async () => {
          await encerrarConsulta(consulta, tipo === 'cancelar' ? { tipo, motivoCancelamento } : { tipo, diagnostico, tratamento });
          aoSalvar();
        }); }} />
      <Botao titulo="Voltar" variante="secundario" aoPressionar={aoVoltar} />
    </TelaClinica>
  );
}

export default function TelaConsultas() {
  const { consulta: id } = useLocalSearchParams<{ consulta?: string }>();
  const { usuario } = useAuth();
  const { sincronizar, sincronizando, invalidarDados } = useSincronizacao();
  const { registros, carregando, erro: erroLeitura } = useRegistrosClinica('consultas');
  const { registros: veterinarios } = useRegistrosClinica('veterinarios');
  const [formulario, setFormulario] = useState<'novo' | 'corrigir' | 'cancelar' | 'realizar' | null>(null);
  const [status, setStatus] = useState<keyof typeof STATUS_CONSULTA | ''>('');
  const [veterinarioId, setVeterinarioId] = useState('');
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [mostrarPeriodo, setMostrarPeriodo] = useState(false);
  const { erro, ocupado, executar, limparErro } = useOperacaoClinica();
  const recepcao = usuario?.perfil === 'RECEPCAO';
  const dono = veterinarios.find((vet) => usuario?.id && vet.usuarioId === usuario.id)?.id;
  const agenda = registros.filter((consulta) => recepcao || consulta.veterinarioId === dono);
  const selecionada = agenda.find((consulta) => consulta.id === id);

  function atualizar() {
    invalidarDados();
    void sincronizar();
  }

  if (recepcao && usuario && (formulario === 'novo' || (formulario === 'corrigir' && selecionada))) {
    return <FormularioAgenda usuarioId={usuario.id} registro={formulario === 'corrigir' ? selecionada : undefined}
      aoVoltar={() => setFormulario(null)} aoSalvar={(salvo) => {
        setFormulario(null);
        router.setParams({ consulta: salvo });
        atualizar();
      }} />;
  }

  if (selecionada && ((formulario === 'cancelar' && recepcao) || (formulario === 'realizar' && !recepcao))) {
    return <FormularioEncerramento consulta={selecionada} tipo={formulario} aoVoltar={() => setFormulario(null)}
      aoSalvar={() => { setFormulario(null); atualizar(); }} />;
  }

  if (selecionada) {
    const rejeitada = selecionada.syncStatus === 'erro';
    const podeEncerrar = selecionada.status === 'AGENDADA' && selecionada.syncStatus === 'sincronizado';
    return (
      <TelaClinica>
        <Botao titulo="Voltar à agenda" icone="arrow-back" variante="secundario" aoPressionar={() => {
          router.setParams({ consulta: '' });
          limparErro();
        }} />
        <TituloClinica>Consulta de {selecionada.pet.nome}</TituloClinica>
        <StatusLocal registro={selecionada} />
        <Cartao titulo="Dados da consulta">
          <LinhaInfo rotulo="Veterinário" valor={selecionada.veterinario.nome} />
          <LinhaInfo rotulo="Horário" valor={formatarDataHoraClinica(selecionada.dataHora)} />
          <LinhaInfo rotulo="Duração" valor={`${selecionada.duracaoMinutos} min`} />
          <LinhaInfo rotulo="Motivo" valor={selecionada.motivo} />
          <LinhaInfo rotulo="Status" valor={STATUS_CONSULTA[selecionada.status]} />
          {!!selecionada.diagnostico && <LinhaInfo rotulo="Diagnóstico" valor={selecionada.diagnostico} />}
          {!!selecionada.tratamento && <LinhaInfo rotulo="Tratamento" valor={selecionada.tratamento} />}
          {!!selecionada.motivoCancelamento && <LinhaInfo rotulo="Cancelamento" valor={selecionada.motivoCancelamento} />}
        </Cartao>
        {!!erro && <Aviso tipo="erro" mensagem={erro} />}
        {recepcao && rejeitada && selecionada.syncOperacao === 'upsert' &&
          <Botao titulo="Corrigir agendamento" icone="create-outline" aoPressionar={() => setFormulario('corrigir')} />}
        {recepcao && (podeEncerrar || (rejeitada && selecionada.syncOperacao === 'cancelar')) &&
          <Botao titulo="Cancelar consulta" variante="perigo" aoPressionar={() => setFormulario('cancelar')} />}
        {!recepcao && (podeEncerrar || (rejeitada && selecionada.syncOperacao === 'realizar')) &&
          <Botao titulo="Registrar atendimento" icone="medical-outline" aoPressionar={() => setFormulario('realizar')} />}
        {rejeitada && selecionada.syncOperacao !== 'upsert' && <Botao titulo="Consultar versão do servidor"
          variante="secundario" carregando={ocupado} aoPressionar={() => {
            void executar(async () => { await recuperarRegistro('consultas', selecionada); atualizar(); });
          }} />}
        <Botao titulo="Abrir dados do pet" variante="secundario" aoPressionar={() => router.push({
          pathname: '/pets', params: { pet: selecionada.petId },
        })} />
      </TelaClinica>
    );
  }

  const inicio = de.trim() ? dataDeFormulario(de) : null;
  const fim = ate.trim() ? dataDeFormulario(ate) : null;
  const periodoInvalido = Boolean((de.trim() && !inicio) || (ate.trim() && !fim) || (inicio && fim && inicio > fim));
  const hoje = diaNaClinica();
  const consultas = agenda.filter((consulta) => {
    const dia = diaNaClinica(consulta.dataHora);
    return (!status || consulta.status === status) && (!veterinarioId || consulta.veterinarioId === veterinarioId) &&
      (!inicio || dia >= inicio) && (!fim || dia <= fim);
  }).sort((a, b) => a.dataHora.localeCompare(b.dataHora));

  return (
    <TelaClinica>
      <TituloClinica>{recepcao ? 'Agenda de consultas' : 'Minha agenda'}</TituloClinica>
      {recepcao && <Botao titulo="Agendar consulta" icone="add" aoPressionar={() => setFormulario('novo')} />}
      <SelecaoClinica rotulo="Filtrar por status" valor={status} opcoes={statusOpcoes} opcional aoAlterar={setStatus} />
      {recepcao && <>
        <SelecaoClinica rotulo="Filtrar por veterinário" valor={veterinarioId} aoAlterar={setVeterinarioId}
          opcoes={veterinarios.map((vet) => ({ valor: vet.id, rotulo: vet.nome }))} opcional busca />
        <Botao titulo={mostrarPeriodo ? 'Ocultar período' : 'Filtrar por período'} icone="calendar-outline" variante="secundario"
          aoPressionar={() => setMostrarPeriodo(!mostrarPeriodo)} />
        {mostrarPeriodo && <View style={styles.datas}>
          <View style={styles.data}><CampoTexto rotulo="De" valor={de} aoAlterar={setDe} placeholder="DD/MM/AAAA" maxLength={10} /></View>
          <View style={styles.data}><CampoTexto rotulo="Até" valor={ate} aoAlterar={setAte} placeholder="DD/MM/AAAA" maxLength={10} /></View>
        </View>}
      </>}
      {periodoInvalido && <Aviso tipo="erro" mensagem="Informe datas válidas e um período em ordem cronológica." />}
      {!!erroLeitura && <Aviso tipo="erro" mensagem={erroLeitura} />}
      {carregando && <Carregando />}
      {!carregando && !recepcao && !dono && <Aviso tipo="info" mensagem="Peça à Recepção para vincular sua conta ao cadastro profissional." />}
      {!carregando && !consultas.length && <TextoClinica>Nenhuma consulta no período selecionado.</TextoClinica>}
      {!periodoInvalido && consultas.map((consulta) => (
        <LinhaClinica key={consulta.id} nome={consulta.pet.nome} estado={consulta}
          legenda={`${diaNaClinica(consulta.dataHora) === hoje ? 'Hoje · ' : ''}${formatarDataHoraClinica(consulta.dataHora)} · ${STATUS_CONSULTA[consulta.status]} · ${consulta.veterinario.nome}`}
          aoPressionar={() => router.setParams({ consulta: consulta.id })} />
      ))}
      <Botao titulo="Atualizar agenda" icone="refresh-outline" variante="secundario" carregando={sincronizando}
        aoPressionar={() => { void sincronizar(); }} />
    </TelaClinica>
  );
}

const styles = StyleSheet.create({ datas: { flexDirection: 'row', gap: espacamento.sm }, data: { flex: 1 } });
