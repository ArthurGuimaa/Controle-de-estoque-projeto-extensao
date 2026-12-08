// Esquemas de validação dos formulários (Zod). Os valores dos campos chegam como texto.
import { z } from 'zod';
import { lerNumero } from './formatar';

z.config(z.locales.pt());

const obrigatorio = (mensagem: string, max = 100) =>
  z.string().trim().min(1, mensagem).max(max, `Use no máximo ${max} caracteres.`);

const opcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres.`)
    .transform((v) => (v === '' ? null : v));

/** Número digitado em um campo de texto ("2,5"). */
const numero = (minimo: number, mensagemMinimo: string) =>
  z
    .string()
    .trim()
    .min(1, 'Preencha este campo.')
    .transform(lerNumero)
    .pipe(z.number({ error: 'Digite um número válido (ex.: 2,5).' }).min(minimo, mensagemMinimo));

export const esquemaLogin = z.object({
  email: obrigatorio('Informe o e-mail.'),
  senha: z.string().min(1, 'Informe a senha.'),
});

const senhaNova = z
  .string()
  .min(8, 'A senha precisa ter pelo menos 8 caracteres.')
  .max(72, 'Use no máximo 72 caracteres.');

export const esquemaAlterarSenha = z
  .object({
    senhaAtual: z.string().min(1, 'Informe a senha atual.'),
    novaSenha: senhaNova,
    confirmacao: z.string(),
  })
  .refine((v) => v.novaSenha === v.confirmacao, {
    path: ['confirmacao'],
    message: 'As senhas não conferem.',
  });

/** Administrador definindo uma senha provisória para outra pessoa. */
export const esquemaRedefinirSenha = z
  .object({
    novaSenha: senhaNova,
    confirmacao: z.string(),
  })
  .refine((v) => v.novaSenha === v.confirmacao, {
    path: ['confirmacao'],
    message: 'As senhas não conferem.',
  });

/** Chefe editando nome, e-mail e telefone de uma conta. */
export const esquemaEditarUsuario = z.object({
  nome: obrigatorio('Informe o nome.').min(2, 'O nome precisa ter pelo menos 2 caracteres.'),
  email: z.email('Informe um e-mail válido.'),
  telefone: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[0-9()+\-\s]{8,20}$/.test(v), {
      message: 'Informe um telefone válido, ex.: (62) 99999-0000.',
    })
    .transform((v) => (v === '' ? null : v)),
});

/** Cliente criando a própria conta na vitrine. */
export const esquemaCadastro = z
  .object({
    nome: obrigatorio('Informe seu nome.').min(2, 'O nome precisa ter pelo menos 2 caracteres.'),
    email: z.email('Informe um e-mail válido.'),
    telefone: z
      .string()
      .trim()
      .regex(/^[0-9()+\-\s]{8,20}$/, 'Informe um telefone válido, ex.: (62) 99999-0000.'),
    senha: senhaNova,
    confirmacao: z.string(),
    consentimento: z.literal(true, { error: 'É preciso concordar com o aviso de privacidade.' }),
  })
  .refine((v) => v.senha === v.confirmacao, {
    path: ['confirmacao'],
    message: 'As senhas não conferem.',
  });

export const esquemaUsuario = z.object({
  nome: obrigatorio('Informe o nome.').min(2, 'O nome precisa ter pelo menos 2 caracteres.'),
  email: z.email('Informe um e-mail válido.'),
  senha: senhaNova,
  perfil: z.enum(['ADMIN', 'OPERADOR']),
});

export const esquemaCategoria = z.object({
  nome: obrigatorio('Informe o nome.', 60).min(2, 'O nome precisa ter pelo menos 2 caracteres.'),
  descricao: opcional(255),
});

export const esquemaFornecedor = z.object({
  nome: obrigatorio('Informe o nome.').min(2, 'O nome precisa ter pelo menos 2 caracteres.'),
  telefone: opcional(20),
  email: z
    .union([z.email('Informe um e-mail válido.'), z.literal('')])
    .transform((v) => (v === '' ? null : v)),
  observacoes: opcional(500),
});

export const esquemaMaterial = z.object({
  nome: obrigatorio('Informe o nome.').min(2, 'O nome precisa ter pelo menos 2 caracteres.'),
  cor: opcional(40),
  descricao: opcional(255),
  unidade: z.enum(['METRO', 'CENTIMETRO', 'UNIDADE', 'CARRETEL', 'ROLO', 'PACOTE', 'GRAMA'], {
    error: 'Escolha a unidade.',
  }),
  categoriaId: z.string().min(1, 'Escolha a categoria.').transform(Number),
  estoqueMinimo: numero(0, 'Não pode ser negativo.'),
  custoUnitario: numero(0, 'Não pode ser negativo.'),
  quantidadeInicial: z
    .string()
    .trim()
    .transform((v) => (v === '' ? 0 : lerNumero(v)))
    .pipe(z.number({ error: 'Digite um número válido.' }).min(0, 'Não pode ser negativo.')),
  fornecedorIds: z.array(z.number()),
});

export const esquemaMovimentacao = z
  .object({
    tipo: z.enum(['ENTRADA', 'SAIDA', 'AJUSTE']),
    quantidade: z
      .string()
      .trim()
      .min(1, 'Informe a quantidade.')
      .transform(lerNumero)
      .pipe(z.number({ error: 'Digite um número válido (ex.: 2,5).' })),
    motivo: z.string().trim().max(255, 'Use no máximo 255 caracteres.'),
  })
  .superRefine((v, ctx) => {
    if (v.tipo === 'AJUSTE') {
      if (v.quantidade < 0)
        ctx.addIssue({
          code: 'custom',
          path: ['quantidade'],
          message: 'O saldo não pode ser negativo.',
        });
      if (!v.motivo)
        ctx.addIssue({ code: 'custom', path: ['motivo'], message: 'Informe o motivo do ajuste.' });
    } else if (v.quantidade <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['quantidade'],
        message: 'A quantidade deve ser maior que zero.',
      });
    }
  });

export const esquemaProduto = z.object({
  nome: obrigatorio('Informe o nome.').min(2, 'O nome precisa ter pelo menos 2 caracteres.'),
  descricao: opcional(1000),
  preco: z
    .string()
    .trim()
    .transform((v) => (v === '' ? null : lerNumero(v)))
    .pipe(
      z.number({ error: 'Digite um preço válido.' }).min(0, 'Não pode ser negativo.').nullable(),
    ),
  imagemUrl: z
    .union([z.url('Informe um endereço válido (https://...).'), z.literal('')])
    .transform((v) => (v === '' ? null : v)),
  visivelPublico: z.boolean(),
  materiais: z.array(
    z.object({
      materialId: z.number(),
      quantidade: z
        .string()
        .transform(lerNumero)
        .pipe(
          z
            .number({ error: 'Quantidade inválida na ficha técnica.' })
            .positive('Quantidades da ficha técnica devem ser maiores que zero.'),
        ),
    }),
  ),
});

/** Pedido do cliente logado (nome e telefone vêm da conta). */
export const esquemaEncomenda = z.object({
  descricao: z
    .string()
    .trim()
    .min(5, 'Descreva o pedido com pelo menos 5 caracteres.')
    .max(1000, 'Use no máximo 1000 caracteres.'),
  produtoId: z.string().transform((v) => (v === '' ? null : Number(v))),
});
