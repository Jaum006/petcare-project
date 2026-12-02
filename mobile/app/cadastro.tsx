import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { CampoTexto } from '@/components/CampoTexto';
import { SelecaoClinica, TelaClinica, TituloClinica } from '@/components/ClinicaUI';
import { useAuth } from '@/contexts/AuthContext';
import { useSincronizacao } from '@/contexts/SyncContext';
import { useRegistrosClinica } from '@/hooks/useClinica';
import { useOperacaoClinica } from '@/hooks/useOperacaoClinica';
import type { Perfil } from '@/types/usuario';

const perfis = [{ valor: 'RECEPCAO', rotulo: 'Recepção' }, { valor: 'VETERINARIO', rotulo: 'Veterinário' }] as const;

export default function TelaCadastro() {
  const { veterinario } = useLocalSearchParams<{ veterinario?: string }>();
  const { cadastrar } = useAuth();
  const { sincronizar } = useSincronizacao();
  const { registros } = useRegistrosClinica('veterinarios');
  const { ocupado, erro, executar } = useOperacaoClinica();
  const candidatos = registros.filter((vet) => vet.ativo && !vet.usuarioId && vet.syncStatus === 'sincronizado');
  const [perfil, setPerfil] = useState<Perfil>(veterinario ? 'VETERINARIO' : 'RECEPCAO');
  const [idVet, setIdVet] = useState(veterinario ?? '');
  const selecionado = candidatos.find((vet) => vet.id === idVet);
  const [nome, setNome] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [senha, setSenha] = useState('');
  const [crmv, setCrmv] = useState<string | null>(null);
  const nomeAtual = nome ?? selecionado?.nome ?? '';
  const emailAtual = email ?? selecionado?.email ?? '';
  const crmvAtual = crmv ?? selecionado?.crmv ?? '';

  return (
    <TelaClinica>
      <TituloClinica>Nova conta de funcionário</TituloClinica>
      <SelecaoClinica rotulo="Perfil" valor={perfil} opcoes={perfis} aoAlterar={(valor) => { if (valor) setPerfil(valor); }} />
      {perfil === 'VETERINARIO' && <>
        <SelecaoClinica rotulo="Cadastro profissional" valor={idVet} aoAlterar={(id) => {
          setIdVet(id); setNome(null); setEmail(null); setCrmv(null);
        }} opcoes={candidatos.map((vet) => ({ valor: vet.id, rotulo: `${vet.nome} · ${vet.crmv}` }))} busca />
        {!candidatos.length && <Aviso tipo="info" mensagem="Cadastre e sincronize um veterinário ativo sem conta vinculada." />}
        <CampoTexto rotulo="CRMV" valor={crmvAtual} aoAlterar={setCrmv} placeholder="GO-12345" autoCapitalize="characters" obrigatorio />
      </>}
      <CampoTexto rotulo="Nome" valor={nomeAtual} aoAlterar={setNome} maxLength={100} obrigatorio />
      <CampoTexto rotulo="E-mail" valor={emailAtual} aoAlterar={setEmail} keyboardType="email-address" autoCapitalize="none" maxLength={254} obrigatorio />
      <CampoTexto rotulo="Senha" valor={senha} aoAlterar={setSenha} secureTextEntry autoCapitalize="none" maxLength={72} obrigatorio />
      {!!erro && <Aviso tipo="erro" mensagem={erro} />}
      <Botao titulo="Criar conta" icone="person-add-outline" carregando={ocupado}
        desabilitado={perfil === 'VETERINARIO' && !selecionado} aoPressionar={() => { void executar(async () => {
          if (nomeAtual.trim().length < 3 || !emailAtual.trim() || senha.length < 6) {
            throw new Error('Informe nome, e-mail e uma senha com pelo menos seis caracteres.');
          }
          await cadastrar({ nome: nomeAtual, email: emailAtual, senha,
            perfil, ...(perfil === 'VETERINARIO' && { veterinarioId: idVet, crmv: crmvAtual }) });
          void sincronizar();
          router.back();
        }); }} />
    </TelaClinica>
  );
}
