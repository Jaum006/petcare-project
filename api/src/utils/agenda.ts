import { ErroAplicacao } from './erros';

const FUSO_CLINICA = 'America/Sao_Paulo';
const diaFormatador = new Intl.DateTimeFormat('sv-SE', { timeZone: FUSO_CLINICA });
const horarioFormatador = new Intl.DateTimeFormat('en-GB', {
  timeZone: FUSO_CLINICA, weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

export function diaNaClinica(data: Date): string {
  return diaFormatador.format(data);
}

export function fimDaConsulta(inicio: Date, duracaoMinutos: number): Date {
  return new Date(inicio.getTime() + duracaoMinutos * 60_000);
}

export function validarExpediente(inicio: Date, duracaoMinutos: number, agora = new Date()): void {
  if (inicio <= agora) throw new ErroAplicacao(400, 'VALIDACAO', 'Escolha um horário futuro.');
  const fim = fimDaConsulta(inicio, duracaoMinutos);
  const partes = Object.fromEntries(horarioFormatador.formatToParts(inicio).map(({ type, value }) => [type, value]));
  const minutos = Number(partes.hour) * 60 + Number(partes.minute) + Number(partes.second) / 60 + inicio.getUTCMilliseconds() / 60_000;
  if (partes.weekday === 'Sun' || minutos < 480 || minutos + duracaoMinutos > 1080 || diaNaClinica(inicio) !== diaNaClinica(fim)) {
    throw new ErroAplicacao(400, 'VALIDACAO', 'As consultas devem começar e terminar de segunda a sábado, entre 08h e 18h.');
  }
}
