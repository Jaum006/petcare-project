const fuso = 'America/Sao_Paulo';
const dataISO = new Intl.DateTimeFormat('en-CA', {
  timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit',
});
const horario = new Intl.DateTimeFormat('pt-BR', {
  timeZone: fuso, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const dataHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: fuso, dateStyle: 'short', timeStyle: 'short',
});
const fusoComDeslocamento = new Intl.DateTimeFormat('en', { timeZone: fuso, timeZoneName: 'shortOffset' });

export function diaNaClinica(data: Date | string = new Date()): string {
  const partes = Object.fromEntries(dataISO.formatToParts(new Date(data)).map(({ type, value }) => [type, value]));
  return `${partes.year}-${partes.month}-${partes.day}`;
}

export function horaNaClinica(data: string): string {
  return horario.format(new Date(data));
}

export function formatarDataHoraClinica(data: string): string {
  return dataHora.format(new Date(data));
}

export function dataEmPortugues(iso: string): string {
  return iso.slice(0, 10).split('-').reverse().join('/');
}

export function dataDeFormulario(valor: string): string | null {
  const entrada = valor.trim();
  const dia = /^\d{2}\/\d{2}\/\d{4}$/.test(entrada) ? entrada.split('/').reverse().join('-') : entrada;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return null;
  const data = new Date(`${dia}T00:00:00.000Z`);
  return Number.isFinite(data.getTime()) && data.toISOString().slice(0, 10) === dia ? dia : null;
}

export function horarioAgenda(dia: string, hora: string, duracao: number): string {
  const data = dataDeFormulario(dia);
  if (!data || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)) throw new Error('Informe data e horário válidos.');
  const localComoUtc = new Date(`${data}T${hora}:00Z`);
  const deslocamento = fusoComDeslocamento.formatToParts(localComoUtc).find((parte) => parte.type === 'timeZoneName')?.value;
  const partesFuso = /^GMT([+-])(\d{1,2})(?::(\d{2}))?$/.exec(deslocamento ?? '');
  const minutosFuso = partesFuso
    ? (partesFuso[1] === '-' ? -1 : 1) * (Number(partesFuso[2]) * 60 + Number(partesFuso[3] ?? 0))
    : 0;
  const instante = new Date(localComoUtc.getTime() - minutosFuso * 60_000);
  if (diaNaClinica(instante) !== data || horaNaClinica(instante.toISOString()) !== hora) {
    throw new Error('O horário informado não existe no fuso da clínica.');
  }
  const partesHora = hora.split(':').map(Number);
  const minutos = partesHora[0] * 60 + partesHora[1];
  if (instante <= new Date()) throw new Error('Escolha um horário futuro.');
  if (!Number.isInteger(duracao) || duracao < 1 || minutos < 480 || minutos + duracao > 1080 || localComoUtc.getUTCDay() === 0) {
    throw new Error('A consulta deve começar e terminar de segunda a sábado, entre 08h e 18h.');
  }
  return instante.toISOString();
}
