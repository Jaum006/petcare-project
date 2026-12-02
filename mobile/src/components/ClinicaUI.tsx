import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { espacamento, fontes, raios, TAMANHO_MINIMO_TOQUE, useTema, type Cores } from '@/theme';
import type { EstadoLocal } from '@/types/clinica';
import { Aviso } from './Aviso';
import { BadgeSync } from './BadgeSync';
import { Botao } from './Botao';
import { CampoTexto } from './CampoTexto';
import { Icone } from './Icone';
import { Tela } from './Tela';

export function TelaClinica({ children }: { children: ReactNode }) {
  const { cores } = useTema();
  const styles = criarEstilos(cores);
  return (
    <Tela>
      <KeyboardAvoidingView style={styles.pagina} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.conteudo}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Tela>
  );
}

export function TituloClinica({ children }: { children: ReactNode }) {
  const { cores } = useTema();
  const styles = criarEstilos(cores);
  return <Text style={styles.titulo} accessibilityRole="header">{children}</Text>;
}

export function TextoClinica({ children }: { children: ReactNode }) {
  const { cores } = useTema();
  const styles = criarEstilos(cores);
  return <Text style={styles.texto}>{children}</Text>;
}

export function StatusLocal({ registro }: { registro: Pick<EstadoLocal, 'syncStatus' | 'syncErro'> }) {
  return (
    <>
      <BadgeSync status={registro.syncStatus} />
      {!!registro.syncErro && <Aviso tipo="erro" mensagem={registro.syncErro} />}
    </>
  );
}

export function LinhaClinica({ nome, legenda, aoPressionar, estado }: {
  nome: string; legenda?: string; aoPressionar: () => void; estado?: EstadoLocal;
}) {
  const { cores } = useTema();
  const styles = criarEstilos(cores);
  return (
    <Pressable onPress={aoPressionar} accessibilityRole="button" style={styles.linha}>
      <View style={styles.descricao}>
        <Text style={styles.nome}>{nome}</Text>
        {!!legenda && <Text style={styles.texto}>{legenda}</Text>}
        {estado && <StatusLocal registro={estado} />}
      </View>
      <Icone name="chevron-forward" size={20} color={cores.textoSuave} />
    </Pressable>
  );
}

export function SelecaoClinica<T extends string>({ rotulo, valor, opcoes, aoAlterar, opcional, busca }: {
  rotulo: string;
  valor: T | '';
  opcoes: readonly { valor: T; rotulo: string }[];
  aoAlterar: (valor: T | '') => void;
  opcional?: boolean;
  busca?: boolean;
}) {
  const { cores } = useTema();
  const styles = criarEstilos(cores);
  const [aberto, setAberto] = useState(false);
  const [filtro, setFiltro] = useState('');
  const selecionado = opcoes.find((opcao) => opcao.valor === valor);
  const visiveis = filtro
    ? opcoes.filter((opcao) => textoParaBusca(opcao.rotulo).includes(textoParaBusca(filtro)))
    : opcoes;

  function escolher(opcao: T | '') {
    aoAlterar(opcao);
    setAberto(false);
  }

  return (
    <View style={styles.campo}>
      <Text style={styles.nome}>{rotulo}</Text>
      <Botao titulo={selecionado?.rotulo ?? 'Selecionar'} icone="chevron-down" variante="secundario"
        rotuloAcessibilidade={`${rotulo}, ${selecionado?.rotulo ?? 'selecione uma opção'}`}
        aoPressionar={() => { setFiltro(''); setAberto(true); }} />
      <Modal visible={aberto} animationType="slide" onRequestClose={() => setAberto(false)}>
        <TelaClinica>
          <TituloClinica>{rotulo}</TituloClinica>
          {busca && <CampoTexto rotulo="Buscar" valor={filtro} aoAlterar={setFiltro} />}
          {opcional && <LinhaClinica nome="Todas as opções" aoPressionar={() => escolher('')} />}
          {visiveis.map((opcao) => (
            <Pressable key={opcao.valor} onPress={() => escolher(opcao.valor)} accessibilityRole="button"
              accessibilityState={{ selected: opcao.valor === valor }} style={styles.linha}>
              <Text style={styles.nome}>{opcao.rotulo}</Text>
              {opcao.valor === valor && <Icone name="checkmark" size={20} color={cores.primariaTexto} />}
            </Pressable>
          ))}
          {!visiveis.length && <TextoClinica>Nenhuma opção disponível.</TextoClinica>}
          <Botao titulo="Fechar" variante="secundario" aoPressionar={() => setAberto(false)} />
        </TelaClinica>
      </Modal>
    </View>
  );
}

export function textoParaBusca(valor: string): string {
  return valor.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
}

function criarEstilos(cores: Cores) {
  return StyleSheet.create({
    pagina: { flex: 1 },
    conteudo: { padding: espacamento.md, paddingBottom: espacamento.xl, gap: espacamento.md },
    titulo: { fontSize: fontes.grande, fontWeight: '700', color: cores.texto },
    texto: { fontSize: fontes.normal, color: cores.textoSecundario },
    nome: { fontSize: fontes.normal, color: cores.texto, fontWeight: '600' },
    campo: { gap: espacamento.xs },
    linha: {
      minHeight: TAMANHO_MINIMO_TOQUE, padding: espacamento.md, borderRadius: raios.md, borderWidth: 1,
      borderColor: cores.borda, backgroundColor: cores.fundo, flexDirection: 'row',
      alignItems: 'center', justifyContent: 'space-between', gap: espacamento.sm,
    },
    descricao: { flex: 1, alignItems: 'flex-start', gap: espacamento.xs },
  });
}
