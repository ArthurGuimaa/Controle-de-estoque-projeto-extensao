import type { Perfil, StatusEncomenda, TipoMovimentacao, UnidadeMedida } from './tipos.js';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  telefone: string | null;
  perfil: Perfil;
  ativo: boolean;
  criadoEm: Date;
}

export interface UsuarioComSenha extends Usuario {
  senhaHash: string;
}

export interface Categoria {
  id: number;
  nome: string;
  descricao: string | null;
  totalMateriais: number;
}

export interface Fornecedor {
  id: number;
  nome: string;
  telefone: string | null;
  email: string | null;
  observacoes: string | null;
}

export interface Referencia {
  id: number;
  nome: string;
}

export interface Material {
  id: number;
  nome: string;
  descricao: string | null;
  cor: string | null;
  unidade: UnidadeMedida;
  quantidade: number;
  estoqueMinimo: number;
  custoUnitario: number;
  ativo: boolean;
  categoriaId: number;
  categoria: Referencia | null;
  fornecedores: Referencia[];
  abaixoDoMinimo: boolean;
}

export interface Movimentacao {
  id: number;
  tipo: TipoMovimentacao;
  quantidade: number;
  saldoAnterior: number;
  saldoPosterior: number;
  motivo: string | null;
  criadoEm: Date;
  materialId: number;
  material: (Referencia & { unidade: UnidadeMedida }) | null;
  usuarioId: number;
  usuario: Referencia | null;
  produtoId: number | null;
}

export interface ItemFichaTecnica {
  materialId: number;
  nome: string;
  unidade: UnidadeMedida;
  quantidade: number;
}

export interface Produto {
  id: number;
  nome: string;
  descricao: string | null;
  preco: number | null;
  imagemUrl: string | null;
  visivelPublico: boolean;
  materiais: ItemFichaTecnica[];
}

export interface Encomenda {
  id: number;
  nomeCliente: string;
  telefone: string;
  descricao: string;
  status: StatusEncomenda;
  consentimento: boolean;
  observacaoInterna: string | null;
  criadoEm: Date;
  produto: Referencia | null;
  /** cliente que fez o pedido pela conta dele (null nos pedidos antigos, feitos sem conta) */
  clienteId: number | null;
}

/** O que o cliente vê dos próprios pedidos: sem telefone e sem observações internas da equipe. */
export interface EncomendaDoCliente {
  id: number;
  descricao: string;
  status: StatusEncomenda;
  criadoEm: Date;
  produto: Referencia | null;
}
