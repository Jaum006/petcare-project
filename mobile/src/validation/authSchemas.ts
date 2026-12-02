import { z } from 'zod';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Informe o e-mail.')
  .pipe(z.email('Informe um e-mail válido.'));

export const loginSchema = z.object({
  email,
  senha: z.string().min(1, 'Informe a senha.'),
});

export type FormularioLogin = z.input<typeof loginSchema>;
