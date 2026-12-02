import { router } from 'expo-router';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Botao } from '@/components/Botao';
import { Cartao } from '@/components/Cartao';
import { CartaoSincronizacao } from '@/components/CartaoSincronizacao';
import { LinhaInfo } from '@/components/LinhaInfo';
import { Tela } from '@/components/Tela';
import { useAuth } from '@/contexts/AuthContext';
import { useSincronizacao } from '@/contexts/SyncContext';
import { NOMES_PERFIL } from '@/types/usuario';
import { espacamento } from '@/theme';

export default function TelaMais() {
  const { usuario, sair } = useAuth();
  const { pendentes } = useSincronizacao();
  if (!usuario) return null;

  function confirmarSaida() {
    const aviso = pendentes > 0
      ? '\n\nAs alterações pendentes ficam no aparelho e são retomadas quando você entrar nesta conta.'
      : '';
    Alert.alert('Sair da conta', `Deseja realmente sair?${aviso}`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => {
        void sair().catch(() => Alert.alert('Sessão encerrada', 'Não foi possível limpar a sessão armazenada. Abra o app novamente para conferir.'));
      } },
    ]);
  }

  return (
    <Tela>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Cartao titulo="Minha conta">
          <LinhaInfo rotulo="Nome" valor={usuario.nome} />
          <LinhaInfo rotulo="E-mail" valor={usuario.email} />
          <LinhaInfo rotulo="Perfil" valor={NOMES_PERFIL[usuario.perfil]} />
        </Cartao>
        {usuario.perfil === 'RECEPCAO' && <Cartao titulo="Cadastros">
          <View style={styles.acoes}>
            <Botao titulo="Veterinários" icone="medkit-outline" variante="secundario" aoPressionar={() => router.push('/veterinarios')} />
            <Botao titulo="Criar conta de funcionário" icone="person-add-outline" variante="secundario" aoPressionar={() => router.push('/cadastro')} />
          </View>
        </Cartao>}
        <CartaoSincronizacao />
        <Botao titulo="Sair" variante="perigo" icone="log-out-outline" aoPressionar={confirmarSaida} />
      </ScrollView>
    </Tela>
  );
}

const styles = StyleSheet.create({
  conteudo: { padding: espacamento.md, paddingBottom: espacamento.xl },
  acoes: { gap: espacamento.sm },
});
