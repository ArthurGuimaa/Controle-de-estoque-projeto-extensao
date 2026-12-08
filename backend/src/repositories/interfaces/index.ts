import type {
  Categoria,
  Encomenda,
  Fornecedor,
  Material,
  Movimentacao,
  Produto,
  Usuario,
  UsuarioComSenha,
} from '../../domain/entidades.js';
import type { FiltroBusca, PaginatedResult } from '../../domain/PaginatedResult.js';
import type {
  Perfil,
  StatusEncomenda,
  TipoMovimentacao,
  UnidadeMedida,
} from '../../domain/tipos.js';
import type { IRepository } from './IRepository.js';

export type { IRepository };

// ---------- Usuários ----------
export interface UsuarioCriarDados {
  nome: string;
  email: string;
  telefone?: string | null;
  senhaHash: string;
  perfil: Perfil;
}
export interface FiltroUsuario extends FiltroBusca {
  perfil?: Perfil;
}
export interface UsuarioAtualizarDados {
  nome?: string;
  email?: string;
  telefone?: string | null;
  perfil?: Perfil;
  ativo?: boolean;
}
export interface IUsuarioRepository extends IRepository<
  Usuario,
  UsuarioCriarDados,
  UsuarioAtualizarDados,
  FiltroUsuario
> {
  buscarPorEmailComSenha(email: string): Promise<UsuarioComSenha | null>;
  buscarPorIdComSenha(id: number): Promise<UsuarioComSenha | null>;
  atualizarSenha(id: number, senhaHash: string): Promise<void>;
  contarAdminsAtivos(): Promise<number>;
  /** Quantas movimentações de estoque a pessoa registrou (histórico). */
  contarMovimentacoes(id: number): Promise<number>;
  /**
   * Exclui mantendo o histórico: tira da lista, bloqueia o acesso e libera o e-mail
   * e o telefone, mas mantém o nome que aparece nas movimentações.
   */
  arquivar(id: number): Promise<void>;
}

// ---------- Categorias ----------
export interface CategoriaDados {
  nome: string;
  descricao?: string | null;
}
export interface ICategoriaRepository extends IRepository<
  Categoria,
  CategoriaDados,
  Partial<CategoriaDados>,
  FiltroBusca
> {
  buscarPorNome(nome: string): Promise<Categoria | null>;
}

// ---------- Fornecedores ----------
export interface FornecedorDados {
  nome: string;
  telefone?: string | null;
  email?: string | null;
  observacoes?: string | null;
}
export type IFornecedorRepository = IRepository<
  Fornecedor,
  FornecedorDados,
  Partial<FornecedorDados>,
  FiltroBusca
>;

// ---------- Materiais ----------
export interface MaterialDados {
  nome: string;
  descricao?: string | null;
  cor?: string | null;
  unidade: UnidadeMedida;
  estoqueMinimo: number;
  custoUnitario: number;
  categoriaId: number;
  fornecedorIds?: number[];
}
export interface MaterialCriarDados extends MaterialDados {
  quantidadeInicial?: number;
}
export interface FiltroMaterial extends FiltroBusca {
  categoriaId?: number;
  apenasAbaixoDoMinimo?: boolean;
}
export interface IMaterialRepository extends IRepository<
  Material,
  MaterialCriarDados,
  Partial<MaterialDados>,
  FiltroMaterial
> {
  /** Busca o material travando a linha até o fim da transação (evita saldo errado com acessos simultâneos). */
  buscarParaAtualizar(id: number): Promise<Material | null>;
  atualizarQuantidade(id: number, quantidade: number): Promise<void>;
}

// ---------- Movimentações ----------
export interface MovimentacaoDados {
  tipo: TipoMovimentacao;
  quantidade: number;
  saldoAnterior: number;
  saldoPosterior: number;
  motivo?: string | null;
  materialId: number;
  usuarioId: number;
  produtoId?: number | null;
}
export interface FiltroMovimentacao extends FiltroBusca {
  materialId?: number;
  tipo?: TipoMovimentacao;
  inicio?: Date;
  fim?: Date;
}
export interface IMovimentacaoRepository {
  criar(dados: MovimentacaoDados): Promise<Movimentacao>;
  listar(filtro: FiltroMovimentacao): Promise<PaginatedResult<Movimentacao>>;
}

// ---------- Produtos ----------
export interface ProdutoDados {
  nome: string;
  descricao?: string | null;
  preco?: number | null;
  imagemUrl?: string | null;
  visivelPublico: boolean;
  materiais: { materialId: number; quantidade: number }[];
}
export interface FiltroProduto extends FiltroBusca {
  apenasPublicos?: boolean;
}
export type IProdutoRepository = IRepository<
  Produto,
  ProdutoDados,
  Partial<ProdutoDados>,
  FiltroProduto
>;

// ---------- Encomendas ----------
export interface EncomendaCriarDados {
  nomeCliente: string;
  telefone: string;
  descricao: string;
  consentimento: boolean;
  produtoId?: number | null;
  clienteId?: number | null;
}
export interface EncomendaAtualizarDados {
  status?: StatusEncomenda;
  observacaoInterna?: string | null;
}
export interface FiltroEncomenda extends FiltroBusca {
  status?: StatusEncomenda;
  /** só os pedidos deste cliente */
  clienteId?: number;
}
export type IEncomendaRepository = IRepository<
  Encomenda,
  EncomendaCriarDados,
  EncomendaAtualizarDados,
  FiltroEncomenda
>;

// ---------- Relatórios ----------
export interface ResumoEstoque {
  totalMateriais: number;
  materiaisAbaixoDoMinimo: number;
  encomendasAbertas: number;
  movimentacoesUltimos30Dias: number;
}
export interface ValorPorCategoria {
  categoriaId: number;
  categoria: string;
  totalMateriais: number;
  quantidadeTotal: number;
  valorTotal: number;
}
export interface ConsumoMaterial {
  materialId: number;
  material: string;
  unidade: UnidadeMedida;
  quantidadeConsumida: number;
  numeroSaidas: number;
  custoEstimado: number;
}
export interface ContagemPorStatus {
  status: StatusEncomenda;
  total: number;
}
/** Pedidos feitos pela página pública em um mês (indicador do relatório de extensão). */
export interface EncomendasNoMes {
  /** primeiro dia do mês, ex.: 2026-11-01 */
  mes: string;
  recebidas: number;
  entregues: number;
  canceladas: number;
}
export interface IRelatorioRepository {
  resumo(desde: Date): Promise<ResumoEstoque>;
  valorEstoquePorCategoria(): Promise<ValorPorCategoria[]>;
  consumoPorMaterial(inicio: Date, fim: Date, limite: number): Promise<ConsumoMaterial[]>;
  encomendasPorStatus(): Promise<ContagemPorStatus[]>;
  encomendasPorMes(desde: Date): Promise<EncomendasNoMes[]>;
}

// ---------- Transação ----------
export interface RepositoriosTransacionais {
  materiais: IMaterialRepository;
  movimentacoes: IMovimentacaoRepository;
}
/** Executa um trabalho dentro de uma transação: ou tudo é gravado, ou nada. */
export interface IUnitOfWork {
  executar<T>(trabalho: (repos: RepositoriosTransacionais) => Promise<T>): Promise<T>;
}
