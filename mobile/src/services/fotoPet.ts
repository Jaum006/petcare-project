import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export async function escolherFotoPet(origem: 'camera' | 'galeria'): Promise<string | null> {
  if (origem === 'camera') {
    const permissao = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissao.granted) throw new Error('Permita o acesso à câmera nos ajustes ou escolha uma foto da galeria.');
  }
  const opcoes: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, allowsEditing: false };
  const resultado = origem === 'camera'
    ? await ImagePicker.launchCameraAsync(opcoes)
    : await ImagePicker.launchImageLibraryAsync(opcoes);
  if (resultado.canceled) return null;
  const imagem = resultado.assets[0];
  const contexto = ImageManipulator.manipulate(imagem.uri);
  if (Math.max(imagem.width, imagem.height) > 640) {
    contexto.resize(imagem.width >= imagem.height ? { width: 640 } : { height: 640 });
  }
  const renderizada = await contexto.renderAsync();
  const arquivo = await renderizada.saveAsync({ format: SaveFormat.JPEG, compress: 0.68, base64: true });
  if (!arquivo.base64 || arquivo.base64.length > 449_970) throw new Error('Escolha uma foto menor.');
  return `data:image/jpeg;base64,${arquivo.base64}`;
}
