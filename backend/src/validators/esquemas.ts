import { z } from 'zod';
import { ValidacaoError } from '../domain/erros.js';
import { Perfil, StatusEncomenda, TipoMovimentacao, UnidadeMedida } from '../domain/tipos.js';

// mensagens padrão do Zod em português
z.config(z.locales.pt());

/** Valida os dados com o esquema e lança ValidacaoError com a lista de campos inválidos. */
export function validar<T extends z.ZodType>(esquema: T, dados: unknown): z.output<T> {
  const resultado = esquema.safeParse(dados);
  if (!resultado.success) {
    throw new ValidacaoError(
      'Alguns campos estão inválidos.',
      resultado.error.issues.map((i) => ({ campo: i.path.join('.'), mensagem: i.message })),
    );
  }
  return resultado.data;
}

/** Texto opcional: string vazia vira null (apaga o campo). */
const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres.`)
    .nullish()
    .transform((v) => (v === '' ? null : v));

const nome = (min = 2, max = 100) =>
  z
    .string({ error: 'Informe o nome.' })
    .trim()
    .min(min, `O nome precisa ter pelo menos ${min} caracteres.`)
    .max(max, `Use no máximo ${max} caracteres.`);

const id = z.coerce.number().int().positive();
const quantidade = z.coerce.number({ error: 'Informe um número.' });
const booleanoQuery = z
  .enum(['true', 'false'])
  .optional()
  .transform((v) => v === 'true');

// ---------- comuns ----------
export const paramId = z.object({ id });

export const paginacao = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(100).default(10),
  busca: z.string().trim().max(100).optional(),
});

// ---------- autenticação e usuários ----------
const senha = z
  .string({ error: 'Informe a senha.' })
  .min(8, 'A senha precisa ter pelo menos 8 caracteres.')
  .max(72, 'Use no máximo 72 caracteres.');

const telefone = z
  .string({ error: 'Informe um telefone para contato.' })
  .trim()
  .regex(/^[0-9()+\-\s]{8,20}$/, 'Informe um telefone válido, ex.: (62) 99999-0000.');

/** Cliente criando a própria conta na vitrine. */
export const cadastroCliente = z.object({
  nome: nome(),
  email: z.email('Informe um e-mail válido.').trim().toLowerCase(),
  telefone,
  senha,
  consentimento: z.literal(true, {
    error: 'É preciso concordar com o aviso de privacidade para criar a conta.',
  }),
});

export const login = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail.'),
  senha: z.string().min(1, 'Informe a senha.'),
});

export const alterarSenha = z.object({
  senhaAtual: z.string().min(1, 'Informe a senha atual.'),
  novaSenha: senha,
});

export const redefinirSenha = z.object({ novaSenha: senha });

export const usuarioCriar = z.object({
  nome: nome(),
  email: z.email('Informe um e-mail válido.').trim().toLowerCase(),
  telefone: telefone.nullish(),
  senha,
  perfil: z.enum(Perfil),
});

export const filtroUsuario = paginacao.extend({
  perfil: z.enum(Perfil).optional(),
});

export const usuarioAtualizar = z.object({
  nome: nome().optional(),
  email: z.email('Informe um e-mail válido.').trim().toLowerCase().optional(),
  telefone: telefone.nullish(),
  perfil: z.enum(Perfil).optional(),
  ativo: z.boolean().optional(),
});

// ---------- categorias e fornecedores ----------
export const categoria = z.object({
  nome: nome(2, 60),
  descricao: textoOpcional(255),
});

export const fornecedor = z.object({
  nome: nome(),
  telefone: textoOpcional(20),
  email: z
    .union([z.email('Informe um e-mail válido.'), z.literal('')])
    .nullish()
    .transform((v) => (v === '' ? null : v)),
  observacoes: textoOpcional(500),
});

// ---------- materiais ----------
const materialBase = z.object({
  nome: nome(),
  descricao: textoOpcional(255),
  cor: textoOpcional(40),
  unidade: z.enum(UnidadeMedida, { error: 'Escolha a unidade de medida.' }),
  estoqueMinimo: quantidade.min(0, 'O estoque mínimo não pode ser negativo.'),
  custoUnitario: quantidade.min(0, 'O custo não pode ser negativo.'),
  categoriaId: z.coerce
    .number({ error: 'Escolha a categoria.' })
    .int()
    .positive('Escolha a categoria.'),
  fornecedorIds: z.array(id).optional(),
});

export const materialCriar = materialBase.extend({
  quantidadeInicial: quantidade.min(0, 'A quantidade não pode ser negativa.').optional(),
});

export const materialAtualizar = materialBase.partial();

export const filtroMaterial = paginacao.extend({
  categoriaId: id.optional(),
  abaixoDoMinimo: booleanoQuery,
});

// ---------- movimentações ----------
export const movimentacao = z.object({
  materialId: id,
  tipo: z.enum(TipoMovimentacao, { error: 'Escolha o tipo de movimentação.' }),
  quantidade,
  motivo: z.string().trim().max(255).optional(),
});

export const filtroMovimentacao = paginacao.extend({
  materialId: id.optional(),
  tipo: z.enum(TipoMovimentacao).optional(),
  inicio: z.coerce.date().optional(),
  fim: z.coerce.date().optional(),
});

// ---------- produtos ----------
const produtoBase = z.object({
  nome: nome(),
  descricao: textoOpcional(1000),
  preco: z.coerce.number().min(0, 'O preço não pode ser negativo.').nullish(),
  imagemUrl: z
    .union([z.url('Informe um endereço de imagem válido (https://...).'), z.literal('')])
    .nullish()
    .transform((v) => (v === '' ? null : v)),
  visivelPublico: z.boolean().default(true),
  materiais: z
    .array(
      z.object({
        materialId: id,
        quantidade: quantidade.positive('A quantidade deve ser maior que zero.'),
      }),
    )
    .default([]),
});

export const produtoCriar = produtoBase;
export const produtoAtualizar = produtoBase.partial();

export const producao = z.object({
  quantidadePecas: z.coerce
    .number()
    .int('Use um número inteiro.')
    .positive('Informe ao menos 1 peça.'),
});

// ---------- encomendas ----------
/** Pedido feito pelo cliente logado (nome e telefone vêm da conta). */
export const encomendaCliente = z.object({
  descricao: z
    .string({ error: 'Descreva o que você precisa.' })
    .trim()
    .min(5, 'Descreva o pedido com pelo menos 5 caracteres.')
    .max(1000, 'Use no máximo 1000 caracteres.'),
  produtoId: id.nullish(),
});

export const encomendaStatus = z.object({
  status: z.enum(StatusEncomenda),
  observacaoInterna: textoOpcional(500),
});

export const filtroEncomenda = paginacao.extend({
  status: z.enum(StatusEncomenda).optional(),
});

// ---------- relatórios ----------
export const filtroConsumo = z.object({
  inicio: z.coerce.date().optional(),
  fim: z.coerce.date().optional(),
  limite: z.coerce.number().int().min(1).max(50).default(10),
});

export const filtroMeses = z.object({
  meses: z.coerce.number().int().min(1).max(24).default(6),
});
