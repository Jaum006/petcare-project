import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Cartao } from '@/components/Cartao';
import { CartaoResumo } from '@/components/CartaoResumo';
import { CartaoSincronizacao } from '@/components/CartaoSincronizacao';
import { LinhaClinica, TelaClinica, TextoClinica, TituloClinica } from '@/components/ClinicaUI';
import { useAuth } from '@/contexts/AuthContext';
import { useRegistrosClinica } from '@/hooks/useClinica';
import { useTotalTutores } from '@/hooks/useTutores';
import { espacamento, raios, useTema, type Cores } from '@/theme';
import { ESPECIES, STATUS_CONSULTA } from '@/types/clinica';
import { diaNaClinica, formatarDataHoraClinica } from '@/utils/agenda';

function totalExibido(valor: number | null) {
  return valor === null ? '…' : String(valor);
}

export default function TelaInicio() {
  const { cores } = useTema();
  const styles = criarEstilos(cores);
  const { usuario } = useAuth();
  const totalTutores = useTotalTutores();
  const { registros: pets, carregando: carregandoPets } = useRegistrosClinica('pets');
  const { registros: veterinarios, carregando: carregandoVeterinarios } = useRegistrosClinica('veterinarios');
  const { registros: consultas, carregando: carregandoConsultas } = useRegistrosClinica('consultas');
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const intervalo = setInterval(() => setAgora(new Date()), 15_000);
    return () => clearInterval(intervalo);
  }, []);

  if (!usuario) return null;
  const recepcao = usuario.perfil === 'RECEPCAO';
  const profissional = veterinarios.find((vet) => vet.usuarioId === usuario.id);
  const agenda = recepcao ? consultas : consultas.filter((consulta) => consulta.veterinarioId === profissional?.id);
  const hoje = diaNaClinica(agora);
  const dia = agenda.filter((consulta) => diaNaClinica(consulta.dataHora) === hoje);
  const proximas = agenda.filter((consulta) => consulta.status === 'AGENDADA' && new Date(consulta.dataHora) >= agora)
    .sort((a, b) => a.dataHora.localeCompare(b.dataHora)).slice(0, 4);
  const recentes = [...pets].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, 3);
  const contagens = [
    { status: 'AGENDADA', cor: cores.primaria }, { status: 'REALIZADA', cor: cores.secundariaTexto },
    { status: 'CANCELADA', cor: cores.perigoTexto },
  ] as const;

  return (
    <TelaClinica>
      <TituloClinica>Olá, {usuario.nome}</TituloClinica>
      <TextoClinica>{recepcao ? 'Recepção' : 'Veterinário'}</TextoClinica>
      <View style={styles.grade}>
        <CartaoResumo titulo="Tutores" valor={totalExibido(totalTutores)} icone="people" cor={cores.primariaTexto} corFundo={cores.primariaClara} />
        <CartaoResumo titulo="Pets" valor={totalExibido(carregandoPets ? null : pets.length)} icone="paw" cor={cores.secundariaTexto} corFundo={cores.secundariaClara} />
        <CartaoResumo titulo="Consultas hoje" valor={totalExibido(carregandoConsultas ? null : dia.length)} icone="calendar" cor={cores.alertaTexto} corFundo={cores.alertaClara} />
        {recepcao && <CartaoResumo titulo="Veterinários" valor={totalExibido(carregandoVeterinarios ? null : veterinarios.length)}
          icone="medkit" cor={cores.perigoTexto} corFundo={cores.perigoClara} />}
      </View>
      {recepcao && <Cartao titulo="Consultas de hoje por status">
        {contagens.map(({ status, cor }) => {
          const total = dia.filter((consulta) => consulta.status === status).length;
          return (
            <View key={status} style={styles.grafico} accessible accessibilityLabel={`${STATUS_CONSULTA[status]}, ${total}`}>
              <TextoClinica>{STATUS_CONSULTA[status]} · {total}</TextoClinica>
              <View style={styles.trilho}>
                <View style={[styles.barra, { width: `${dia.length ? total / dia.length * 100 : 0}%`, backgroundColor: cor }]} />
              </View>
            </View>
          );
        })}
      </Cartao>}
      <TituloClinica>{recepcao ? 'Próximas consultas' : 'Próximas da minha agenda'}</TituloClinica>
      {!carregandoConsultas && !proximas.length && <TextoClinica>Nenhuma consulta a seguir.</TextoClinica>}
      {proximas.map((consulta) => <LinhaClinica key={consulta.id} nome={consulta.pet.nome}
        legenda={`${formatarDataHoraClinica(consulta.dataHora)} · ${consulta.veterinario.nome}`}
        aoPressionar={() => router.push({ pathname: '/consultas', params: { consulta: consulta.id } })} />)}
      {recepcao && <>
        <TituloClinica>Pets recentes</TituloClinica>
        {!carregandoPets && !recentes.length && <TextoClinica>Nenhum pet cadastrado.</TextoClinica>}
        {recentes.map((pet) => <LinhaClinica key={pet.id} nome={pet.nome} legenda={ESPECIES[pet.especie]}
          aoPressionar={() => router.push({ pathname: '/pets', params: { pet: pet.id } })} />)}
      </>}
      <CartaoSincronizacao />
    </TelaClinica>
  );
}

function criarEstilos(cores: Cores) {
  return StyleSheet.create({
    grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espacamento.sm },
    grafico: { gap: espacamento.xs, marginBottom: espacamento.sm },
    trilho: { backgroundColor: cores.borda, borderRadius: raios.redondo, overflow: 'hidden' },
    barra: { height: 8, borderRadius: raios.redondo },
  });
}
