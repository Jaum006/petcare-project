import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { CampoTexto } from '@/components/CampoTexto';
import { Carregando } from '@/components/Carregando';
import { Cartao } from '@/components/Cartao';
import { LinhaInfo } from '@/components/LinhaInfo';
import { LinhaClinica, StatusLocal, TelaClinica, TextoClinica, TituloClinica, textoParaBusca } from '@/components/ClinicaUI';
import { useAuth } from '@/contexts/AuthContext';
import { useSincronizacao } from '@/contexts/SyncContext';
import { useRegistrosClinica } from '@/hooks/useClinica';
import { useOperacaoClinica } from '@/hooks/useOperacaoClinica';
import { excluirRegistro, salvarVeterinario, vincularVeterinario } from '@/services/clinicaService';
import type { DadosVeterinario, Local, Veterinario } from '@/types/clinica';

function FormularioVeterinario({ registro, aoSalvar, aoVoltar }: {
  registro?: Local<Veterinario>; aoSalvar: (id: string) => void; aoVoltar: () => void;
}) {
  const [nome, setNome] = useState(registro?.nome ?? '');
  const [crmv, setCrmv] = useState(registro?.crmv ?? '');
  const [especialidade, setEspecialidade] = useState(registro?.especialidade ?? '');
  const [telefone, setTelefone] = useState(registro?.telefone ?? '');
  const [email, setEmail] = useState(registro?.email ?? '');
  const [ativo, setAtivo] = useState(registro?.ativo ?? true);
  const { erro, ocupado, executar } = useOperacaoClinica();

  function salvar() {
    void executar(async () => {
      const dados: DadosVeterinario = {
        nome, crmv, especialidade: especialidade.trim() || null,
        telefone: telefone.trim() || null, email: email.trim().toLowerCase() || null, ativo,
      };
      aoSalvar(await salvarVeterinario(dados, registro));
    });
  }

  return (
    <TelaClinica>
      <TituloClinica>{registro ? 'Editar veterinário' : 'Novo veterinário'}</TituloClinica>
      <CampoTexto rotulo="Nome" valor={nome} aoAlterar={setNome} maxLength={100} obrigatorio />
      <CampoTexto rotulo="CRMV" valor={crmv} aoAlterar={setCrmv} placeholder="GO-12345" autoCapitalize="characters" maxLength={15} obrigatorio />
      <CampoTexto rotulo="Especialidade" valor={especialidade} aoAlterar={setEspecialidade} maxLength={100} />
      <CampoTexto rotulo="Telefone" valor={telefone} aoAlterar={setTelefone} keyboardType="phone-pad" maxLength={25} />
      <CampoTexto rotulo="E-mail" valor={email} aoAlterar={setEmail} keyboardType="email-address" autoCapitalize="none" maxLength={254} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}>
        <TextoClinica>Veterinário ativo</TextoClinica>
        <Switch value={ativo} onValueChange={setAtivo} accessibilityLabel="Veterinário ativo" />
      </View>
      {!!erro && <Aviso tipo="erro" mensagem={erro} />}
      <Botao titulo="Salvar veterinário" icone="checkmark" carregando={ocupado} aoPressionar={salvar} />
      <Botao titulo="Voltar" variante="secundario" aoPressionar={aoVoltar} />
    </TelaClinica>
  );
}

export default function TelaVeterinarios() {
  const { veterinario: id } = useLocalSearchParams<{ veterinario?: string }>();
  const { usuario } = useAuth();
  const { invalidarDados, sincronizar, sincronizando } = useSincronizacao();
  const { registros, carregando, erro: erroLeitura } = useRegistrosClinica('veterinarios');
  const [formulario, setFormulario] = useState<'novo' | 'editar' | null>(null);
  const [busca, setBusca] = useState('');
  const [emailVinculo, setEmailVinculo] = useState('');
  const [vinculando, setVinculando] = useState(false);
  const { erro, ocupado, executar, limparErro } = useOperacaoClinica();
  const registro = registros.find((vet) => vet.id === id);
  const recepcao = usuario?.perfil === 'RECEPCAO';

  function atualizar() {
    invalidarDados();
    void sincronizar();
  }

  function excluir(vet: Local<Veterinario>) {
    Alert.alert('Excluir veterinário', `Deseja excluir ${vet.nome}?`, [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => { void executar(async () => {
        await excluirRegistro('veterinarios', vet);
        router.setParams({ veterinario: '' });
        atualizar();
      }); } },
    ]);
  }

  if (recepcao && (formulario === 'novo' || (formulario === 'editar' && registro))) {
    return <FormularioVeterinario registro={formulario === 'editar' ? registro : undefined} aoVoltar={() => setFormulario(null)}
      aoSalvar={(salvo) => {
        setFormulario(null);
        router.setParams({ veterinario: salvo });
        atualizar();
      }} />;
  }

  if (registro) return (
    <TelaClinica>
      <Botao titulo="Voltar à lista" variante="secundario" icone="arrow-back" aoPressionar={() => {
        router.setParams({ veterinario: '' });
        setVinculando(false);
        limparErro();
      }} />
      <TituloClinica>{registro.nome}</TituloClinica>
      <StatusLocal registro={registro} />
      <Cartao titulo="Dados profissionais">
        <LinhaInfo rotulo="CRMV" valor={registro.crmv} />
        <LinhaInfo rotulo="Especialidade" valor={registro.especialidade ?? 'Não informada'} />
        <LinhaInfo rotulo="Telefone" valor={registro.telefone ?? 'Não informado'} />
        <LinhaInfo rotulo="E-mail" valor={registro.email ?? 'Não informado'} />
        <LinhaInfo rotulo="Situação" valor={registro.ativo ? 'Ativo' : 'Inativo'} />
        <LinhaInfo rotulo="Conta" valor={registro.usuarioId ? 'Vinculada' : 'Sem vínculo'} />
      </Cartao>
      {!!erro && <Aviso tipo="erro" mensagem={erro} />}
      {recepcao && <>
        <Botao titulo="Editar" icone="create-outline" aoPressionar={() => setFormulario('editar')} />
        {registro.ativo && registro.syncStatus === 'sincronizado' && !registro.usuarioId && <>
          <Botao titulo="Criar conta para este veterinário" variante="secundario" aoPressionar={() => router.push({
            pathname: '/cadastro', params: { veterinario: registro.id },
          })} />
          <Botao titulo="Vincular conta existente" variante="secundario" aoPressionar={() => setVinculando(!vinculando)} />
          {vinculando && <>
            <CampoTexto rotulo="E-mail da conta existente" valor={emailVinculo} aoAlterar={setEmailVinculo}
              keyboardType="email-address" autoCapitalize="none" />
            <Botao titulo="Confirmar vínculo" carregando={ocupado} aoPressionar={() => { void executar(async () => {
              await vincularVeterinario(registro, emailVinculo);
              setVinculando(false);
              setEmailVinculo('');
              atualizar();
            }); }} />
          </>}
        </>}
        <Botao titulo="Excluir veterinário" variante="perigo" icone="trash-outline" carregando={ocupado} aoPressionar={() => excluir(registro)} />
      </>}
    </TelaClinica>
  );

  const encontrados = registros.filter((vet) => textoParaBusca(`${vet.nome} ${vet.crmv}`).includes(textoParaBusca(busca)))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  return (
    <TelaClinica>
      <TituloClinica>Veterinários</TituloClinica>
      {recepcao && <Botao titulo="Novo veterinário" icone="add" aoPressionar={() => setFormulario('novo')} />}
      <CampoTexto rotulo="Buscar por nome ou CRMV" valor={busca} aoAlterar={setBusca} returnKeyType="search" />
      {!!erroLeitura && <Aviso tipo="erro" mensagem={erroLeitura} />}
      {carregando && <Carregando />}
      {!carregando && !encontrados.length && <TextoClinica>Nenhum veterinário encontrado.</TextoClinica>}
      {encontrados.map((vet) => <LinhaClinica key={vet.id} nome={vet.nome} estado={vet}
        legenda={[vet.crmv, vet.especialidade, vet.ativo ? null : 'Inativo'].filter(Boolean).join(' · ')}
        aoPressionar={() => router.setParams({ veterinario: vet.id })} />)}
      <Botao titulo="Atualizar lista" variante="secundario" carregando={sincronizando} icone="refresh-outline"
        aoPressionar={() => { void sincronizar(); }} />
    </TelaClinica>
  );
}
