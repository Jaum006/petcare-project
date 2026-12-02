import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { CampoTexto } from '@/components/CampoTexto';
import { Carregando } from '@/components/Carregando';
import { Cartao } from '@/components/Cartao';
import { EstadoVazio } from '@/components/EstadoVazio';
import { LinhaInfo } from '@/components/LinhaInfo';
import { LinhaClinica, SelecaoClinica, StatusLocal, TelaClinica, TextoClinica, TituloClinica, textoParaBusca } from '@/components/ClinicaUI';
import { useAuth } from '@/contexts/AuthContext';
import { useSincronizacao } from '@/contexts/SyncContext';
import { useRegistrosClinica } from '@/hooks/useClinica';
import { useOperacaoClinica } from '@/hooks/useOperacaoClinica';
import { useListaTutores } from '@/hooks/useTutores';
import { excluirRegistro, salvarPet } from '@/services/clinicaService';
import { escolherFotoPet } from '@/services/fotoPet';
import { espacamento, raios } from '@/theme';
import { ESPECIES, SEXOS, type DadosPet, type Local, type Pet } from '@/types/clinica';
import { dataDeFormulario, dataEmPortugues, formatarDataHoraClinica } from '@/utils/agenda';

const especies = [
  { valor: 'CAO', rotulo: ESPECIES.CAO }, { valor: 'GATO', rotulo: ESPECIES.GATO }, { valor: 'OUTRO', rotulo: ESPECIES.OUTRO },
] as const;
const sexos = [{ valor: 'M', rotulo: SEXOS.M }, { valor: 'F', rotulo: SEXOS.F }] as const;
const ordenacoes = [{ valor: 'nome', rotulo: 'Nome' }, { valor: 'recentes', rotulo: 'Mais recentes' }] as const;

function FormularioPet({ pet, aoSalvar, aoVoltar }: { pet?: Local<Pet>; aoSalvar: (id: string) => void; aoVoltar: () => void }) {
  const { tutores } = useListaTutores('');
  const [dados, setDados] = useState<DadosPet>({
    nome: pet?.nome ?? '', tutorId: pet?.tutorId ?? '', especie: pet?.especie ?? 'CAO',
    sexo: pet?.sexo ?? 'M', raca: pet?.raca ?? null, peso: pet?.peso ?? null,
    dataNascimento: pet?.dataNascimento ?? null, observacoes: pet?.observacoes ?? null, fotoUri: pet?.fotoUri ?? null,
  });
  const [data, setData] = useState(pet?.dataNascimento ? dataEmPortugues(pet.dataNascimento) : '');
  const [peso, setPeso] = useState(pet?.peso?.toString() ?? '');
  const { ocupado, erro, executar } = useOperacaoClinica();

  function alterar<K extends keyof DadosPet>(campo: K, valor: DadosPet[K]) {
    setDados((anteriores) => ({ ...anteriores, [campo]: valor }));
  }

  function foto(origem: 'camera' | 'galeria') {
    void executar(async () => {
      const imagem = await escolherFotoPet(origem);
      if (imagem) alterar('fotoUri', imagem);
    });
  }

  function salvar() {
    void executar(async () => {
      const dataNascimento = data.trim() ? dataDeFormulario(data) : null;
      if (data.trim() && !dataNascimento) throw new Error('Informe uma data de nascimento válida no formato DD/MM/AAAA.');
      const pesoKg = peso.trim() ? Number(peso.replace(',', '.')) : null;
      const id = await salvarPet({
        ...dados, dataNascimento, peso: pesoKg,
        raca: dados.raca?.trim() || null, observacoes: dados.observacoes?.trim() || null,
      }, pet);
      aoSalvar(id);
    });
  }

  return (
    <TelaClinica>
      <TituloClinica>{pet ? 'Editar pet' : 'Novo pet'}</TituloClinica>
      <CampoTexto rotulo="Nome" valor={dados.nome} aoAlterar={(valor) => alterar('nome', valor)} obrigatorio maxLength={100} />
      <SelecaoClinica rotulo="Tutor responsável" valor={dados.tutorId} busca
        opcoes={tutores.map((tutor) => ({ valor: tutor.id, rotulo: tutor.nome }))} aoAlterar={(valor) => alterar('tutorId', valor)} />
      <SelecaoClinica rotulo="Espécie" valor={dados.especie} opcoes={especies}
        aoAlterar={(valor) => { if (valor) alterar('especie', valor); }} />
      <SelecaoClinica rotulo="Sexo" valor={dados.sexo} opcoes={sexos}
        aoAlterar={(valor) => { if (valor) alterar('sexo', valor); }} />
      <CampoTexto rotulo="Raça" valor={dados.raca ?? ''} aoAlterar={(valor) => alterar('raca', valor)} maxLength={100} />
      <CampoTexto rotulo="Data de nascimento" valor={data} aoAlterar={setData} placeholder="DD/MM/AAAA" maxLength={10} />
      <CampoTexto rotulo="Peso (kg)" valor={peso} aoAlterar={setPeso} keyboardType="decimal-pad" maxLength={10} />
      <CampoTexto rotulo="Observações" valor={dados.observacoes ?? ''} aoAlterar={(valor) => alterar('observacoes', valor)}
        multiline maxLength={500} />
      <TituloClinica>Foto</TituloClinica>
      {!!dados.fotoUri && <Image source={{ uri: dados.fotoUri }} style={styles.foto} accessibilityLabel="Prévia da foto do pet" />}
      <View style={styles.acoes}>
        <Botao titulo="Tirar foto" variante="secundario" icone="camera-outline" desabilitado={ocupado} aoPressionar={() => foto('camera')} />
        <Botao titulo="Escolher na galeria" variante="secundario" icone="image-outline" desabilitado={ocupado} aoPressionar={() => foto('galeria')} />
        {!!dados.fotoUri && <Botao titulo="Remover foto" variante="secundario" desabilitado={ocupado} aoPressionar={() => alterar('fotoUri', null)} />}
      </View>
      {!!erro && <Aviso tipo="erro" mensagem={erro} />}
      <Botao titulo="Salvar pet" icone="checkmark" carregando={ocupado} aoPressionar={salvar} />
      <Botao titulo="Voltar" variante="secundario" desabilitado={ocupado} aoPressionar={aoVoltar} />
    </TelaClinica>
  );
}

export default function TelaPets() {
  const { pet: id } = useLocalSearchParams<{ pet?: string }>();
  const [formulario, setFormulario] = useState<'novo' | 'editar' | null>(null);
  const [busca, setBusca] = useState('');
  const [especie, setEspecie] = useState<keyof typeof ESPECIES | ''>('');
  const [ordem, setOrdem] = useState<'nome' | 'recentes'>('nome');
  const { usuario } = useAuth();
  const { sincronizar, sincronizando, invalidarDados } = useSincronizacao();
  const { registros, carregando, erro: erroLeitura } = useRegistrosClinica('pets');
  const { registros: historico } = useRegistrosClinica('historico');
  const { tutores } = useListaTutores('');
  const { ocupado, erro, executar } = useOperacaoClinica();
  const podeAlterar = usuario?.perfil === 'RECEPCAO';
  const pet = registros.find((registro) => registro.id === id);

  function atualizar() {
    invalidarDados();
    void sincronizar();
  }

  function excluir(registro: Local<Pet>) {
    Alert.alert('Excluir pet', `Deseja excluir ${registro.nome}?`, [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => { void executar(async () => {
        await excluirRegistro('pets', registro);
        router.setParams({ pet: '' });
        atualizar();
      }); } },
    ]);
  }

  if (podeAlterar && (formulario === 'novo' || (formulario === 'editar' && pet))) {
    return <FormularioPet pet={formulario === 'editar' ? pet : undefined} aoVoltar={() => setFormulario(null)}
      aoSalvar={(salvo) => {
        setFormulario(null);
        router.setParams({ pet: salvo });
        atualizar();
      }} />;
  }

  if (id) {
    if (!pet) return (
      <TelaClinica>
        {carregando ? <Carregando /> : <EstadoVazio icone="paw-outline" titulo="Pet indisponível" mensagem="Atualize os dados ou volte à lista." />}
        <Botao titulo="Voltar à lista" variante="secundario" aoPressionar={() => router.setParams({ pet: '' })} />
      </TelaClinica>
    );
    const atendimentos = historico.filter((consulta) => consulta.petId === pet.id).sort((a, b) => b.dataHora.localeCompare(a.dataHora));
    return (
      <TelaClinica>
        <Botao titulo="Voltar à lista" variante="secundario" icone="arrow-back" aoPressionar={() => router.setParams({ pet: '' })} />
        <TituloClinica>{pet.nome}</TituloClinica>
        <StatusLocal registro={pet} />
        {!!pet.fotoUri && <Image source={{ uri: pet.fotoUri }} style={styles.foto} accessibilityLabel={`Foto de ${pet.nome}`} />}
        <Cartao titulo="Dados do pet">
          <LinhaInfo rotulo="Tutor" valor={tutores.find((tutor) => tutor.id === pet.tutorId)?.nome ?? 'Tutor indisponível'} />
          <LinhaInfo rotulo="Espécie" valor={ESPECIES[pet.especie]} />
          <LinhaInfo rotulo="Raça" valor={pet.raca ?? 'Não informada'} />
          <LinhaInfo rotulo="Sexo" valor={SEXOS[pet.sexo]} />
          <LinhaInfo rotulo="Nascimento" valor={pet.dataNascimento ? dataEmPortugues(pet.dataNascimento) : 'Não informado'} />
          <LinhaInfo rotulo="Peso" valor={pet.peso === null ? 'Não informado' : `${pet.peso} kg`} />
          {!!pet.observacoes && <LinhaInfo rotulo="Observações" valor={pet.observacoes} />}
        </Cartao>
        {podeAlterar && <>
          <Botao titulo="Editar pet" icone="create-outline" aoPressionar={() => setFormulario('editar')} />
          <Botao titulo="Excluir pet" variante="perigo" icone="trash-outline" carregando={ocupado} aoPressionar={() => excluir(pet)} />
        </>}
        {!!erro && <Aviso tipo="erro" mensagem={erro} />}
        <TituloClinica>Histórico de atendimentos</TituloClinica>
        {!atendimentos.length && <TextoClinica>Nenhum atendimento registrado.</TextoClinica>}
        {atendimentos.map((consulta) => (
          <Cartao key={consulta.id} titulo={formatarDataHoraClinica(consulta.dataHora)}>
            <LinhaInfo rotulo="Veterinário" valor={consulta.veterinario.nome} />
            <LinhaInfo rotulo="Motivo" valor={consulta.motivo} />
            <LinhaInfo rotulo="Diagnóstico" valor={consulta.diagnostico ?? 'Não informado'} />
            <LinhaInfo rotulo="Tratamento" valor={consulta.tratamento ?? 'Não informado'} />
          </Cartao>
        ))}
      </TelaClinica>
    );
  }

  const encontrados = registros.filter((registro) => (!especie || registro.especie === especie) &&
    textoParaBusca(registro.nome).includes(textoParaBusca(busca))).sort((a, b) =>
    ordem === 'nome' ? a.nome.localeCompare(b.nome, 'pt-BR') : b.criadoEm.localeCompare(a.criadoEm));

  return (
    <TelaClinica>
      <TituloClinica>Pets</TituloClinica>
      {podeAlterar && <Botao titulo="Novo pet" icone="add" aoPressionar={() => setFormulario('novo')} />}
      <CampoTexto rotulo="Buscar por nome" valor={busca} aoAlterar={setBusca} returnKeyType="search" />
      <SelecaoClinica rotulo="Espécie" valor={especie} opcoes={especies} opcional aoAlterar={setEspecie} />
      <SelecaoClinica rotulo="Ordenar por" valor={ordem} opcoes={ordenacoes} aoAlterar={(valor) => { if (valor) setOrdem(valor); }} />
      {!!erroLeitura && <Aviso tipo="erro" mensagem={erroLeitura} />}
      {carregando && <Carregando />}
      {!carregando && !encontrados.length && <EstadoVazio icone="paw-outline" titulo="Nenhum pet encontrado" mensagem="Confira a busca e o filtro de espécie." />}
      {encontrados.map((registro) => (
        <LinhaClinica key={registro.id} nome={registro.nome} legenda={ESPECIES[registro.especie]} estado={registro}
          aoPressionar={() => router.setParams({ pet: registro.id })} />
      ))}
      <Botao titulo="Atualizar lista" icone="refresh-outline" variante="secundario"
        carregando={sincronizando} aoPressionar={() => { void sincronizar(); }} />
    </TelaClinica>
  );
}

const styles = StyleSheet.create({
  acoes: { gap: espacamento.sm },
  foto: { width: '100%', aspectRatio: 1.7, borderRadius: raios.md },
});
