// Tipos das respostas da API (espelham as entidades do back-end).

export type Perfil = 'ADMIN' | 'OPERADOR' | 'CLIENTE';
export type UnidadeMedida =
  'METRO' | 'CENTIMETRO' | 'UNIDADE' | 'CARRETEL' | 'ROLO' | 'PACOTE' | 'GRAMA';
export type TipoMovimentacao = 'ENTRADA' | 'SAIDA' | 'AJUSTE';
export type StatusEncomenda = 'RECEBIDA' | 'EM_PRODUCAO' | 'PRONTA' | 'ENTREGUE' | 'CANCELADA';

export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
  porPagina: number;
  totalPaginas: number;
}

export interface Referencia {
  id: number;
  nome: string;
}

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  telefone: string | null;
  perfil: Perfil;
  ativo: boolean;
  criadoEm: string;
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
  criadoEm: string;
  materialId: number;
  material: (Referencia & { unidade: UnidadeMedida }) | null;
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

export type ProdutoPublico = Omit<Produto, 'materiais' | 'visivelPublico'>;

export interface Encomenda {
  id: number;
  nomeCliente: string;
  telefone: string;
  descricao: string;
  status: StatusEncomenda;
  consentimento: boolean;
  observacaoInterna: string | null;
  criadoEm: string;
  produto: Referencia | null;
}

export interface Resumo {
  totalMateriais: number;
  materiaisAbaixoDoMinimo: number;
  encomendasAbertas: number;
  movimentacoesUltimos30Dias: number;
}

export interface ValorEstoque {
  valorTotal: number;
  categorias: {
    categoriaId: number;
    categoria: string;
    totalMateriais: number;
    quantidadeTotal: number;
    valorTotal: number;
  }[];
}

export interface Consumo {
  inicio: string;
  fim: string;
  itens: {
    materialId: number;
    material: string;
    unidade: UnidadeMedida;
    quantidadeConsumida: number;
    numeroSaidas: number;
    custoEstimado: number;
  }[];
}

export interface EncomendasPorMes {
  total: number;
  itens: { mes: string; recebidas: number; entregues: number; canceladas: number }[];
}

/** O que o cliente vê ao acompanhar o pedido pela página pública (sem dados pessoais). */
/** O que o cliente vê dos próprios pedidos (sem telefone e sem observações internas). */
export interface EncomendaDoCliente {
  id: number;
  descricao: string;
  status: StatusEncomenda;
  criadoEm: string;
  produto: Referencia | null;
}
