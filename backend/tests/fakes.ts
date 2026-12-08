/**
 * Implementações em memória das interfaces de repositório.
 * Permitem testar as regras de negócio dos serviços sem banco de dados,
 * graças à injeção de dependência pelo construtor.
 */
import type {
  Encomenda,
  Material,
  Movimentacao,
  Produto,
  Usuario,
  UsuarioComSenha,
} from '../src/domain/entidades.js';
import { type FiltroBusca, PaginatedResult } from '../src/domain/PaginatedResult.js';
import type { UsuarioAutenticado } from '../src/domain/tipos.js';
import type { IPasswordHasher, ITokenService } from '../src/infra/seguranca.js';
import type {
  EncomendaAtualizarDados,
  EncomendaCriarDados,
  FiltroEncomenda,
  FiltroMaterial,
  FiltroMovimentacao,
  FiltroProduto,
  FiltroUsuario,
  IEncomendaRepository,
  IMaterialRepository,
  IMovimentacaoRepository,
  IProdutoRepository,
  IUnitOfWork,
  IUsuarioRepository,
  MaterialCriarDados,
  MaterialDados,
  MovimentacaoDados,
  ProdutoDados,
  RepositoriosTransacionais,
  UsuarioAtualizarDados,
  UsuarioCriarDados,
} from '../src/repositories/interfaces/index.js';

function paginar<T>(itens: T[], filtro: FiltroBusca): PaginatedResult<T> {
  const inicio = PaginatedResult.calcularSkip(filtro);
  return new PaginatedResult(
    itens.slice(inicio, inicio + filtro.porPagina),
    itens.length,
    filtro.pagina,
    filtro.porPagina,
  );
}

/** Repositório genérico em memória, base para os demais. */
abstract class MemoriaRepository<T extends { id: number }> {
  readonly itens = new Map<number, T>();
  protected proximoId = 1;

  async buscarPorId(id: number): Promise<T | null> {
    const item = this.itens.get(id);
    return item ? structuredClone(item) : null;
  }

  async remover(id: number): Promise<void> {
    this.itens.delete(id);
  }

  protected salvar(item: T): T {
    this.itens.set(item.id, item);
    return structuredClone(item);
  }

  snapshot(): Map<number, T> {
    return new Map([...this.itens].map(([id, item]) => [id, structuredClone(item)]));
  }

  restaurar(copia: Map<number, T>): void {
    this.itens.clear();
    copia.forEach((item, id) => this.itens.set(id, item));
  }
}

export class MaterialMemoria extends MemoriaRepository<Material> implements IMaterialRepository {
  async listar(filtro: FiltroMaterial) {
    return paginar(
      [...this.itens.values()].filter((m) => m.ativo),
      filtro,
    );
  }

  buscarParaAtualizar(id: number) {
    return this.buscarPorId(id);
  }

  async criar(dados: MaterialCriarDados): Promise<Material> {
    const quantidade = dados.quantidadeInicial ?? 0;
    return this.salvar({
      id: this.proximoId++,
      nome: dados.nome,
      descricao: dados.descricao ?? null,
      cor: dados.cor ?? null,
      unidade: dados.unidade,
      quantidade,
      estoqueMinimo: dados.estoqueMinimo,
      custoUnitario: dados.custoUnitario,
      ativo: true,
      categoriaId: dados.categoriaId,
      categoria: null,
      fornecedores: [],
      abaixoDoMinimo: quantidade <= dados.estoqueMinimo,
    });
  }

  async atualizar(id: number, dados: Partial<MaterialDados>): Promise<Material> {
    const { fornecedorIds: _f, ...resto } = dados;
    return this.salvar({ ...this.itens.get(id)!, ...resto });
  }

  async atualizarQuantidade(id: number, quantidade: number): Promise<void> {
    const material = this.itens.get(id)!;
    material.quantidade = quantidade;
    material.abaixoDoMinimo = quantidade <= material.estoqueMinimo;
  }
}

export class MovimentacaoMemoria
  extends MemoriaRepository<Movimentacao>
  implements IMovimentacaoRepository
{
  async criar(dados: MovimentacaoDados): Promise<Movimentacao> {
    return this.salvar({
      id: this.proximoId++,
      ...dados,
      motivo: dados.motivo ?? null,
      produtoId: dados.produtoId ?? null,
      criadoEm: new Date(),
      material: null,
      usuario: null,
    });
  }

  async listar(filtro: FiltroMovimentacao) {
    return paginar([...this.itens.values()], filtro);
  }
}

/** Simula a transação: se o trabalho falhar, os dados voltam ao estado anterior. */
export class UnitOfWorkMemoria implements IUnitOfWork {
  constructor(
    private readonly repos: { materiais: MaterialMemoria; movimentacoes: MovimentacaoMemoria },
  ) {}

  async executar<T>(trabalho: (repos: RepositoriosTransacionais) => Promise<T>): Promise<T> {
    const materiais = this.repos.materiais.snapshot();
    const movimentacoes = this.repos.movimentacoes.snapshot();
    try {
      return await trabalho(this.repos);
    } catch (erro) {
      this.repos.materiais.restaurar(materiais);
      this.repos.movimentacoes.restaurar(movimentacoes);
      throw erro;
    }
  }
}

export class ProdutoMemoria extends MemoriaRepository<Produto> implements IProdutoRepository {
  constructor(private readonly materiais?: MaterialMemoria) {
    super();
  }

  async listar(filtro: FiltroProduto) {
    const itens = [...this.itens.values()].filter(
      (p) => !filtro.apenasPublicos || p.visivelPublico,
    );
    return paginar(itens, filtro);
  }

  async criar(dados: ProdutoDados): Promise<Produto> {
    return this.salvar({
      id: this.proximoId++,
      nome: dados.nome,
      descricao: dados.descricao ?? null,
      preco: dados.preco ?? null,
      imagemUrl: dados.imagemUrl ?? null,
      visivelPublico: dados.visivelPublico,
      materiais: dados.materiais.map((item) => {
        const material = this.materiais?.itens.get(item.materialId);
        return {
          ...item,
          nome: material?.nome ?? '',
          unidade: material?.unidade ?? 'UNIDADE',
        };
      }),
    });
  }

  async atualizar(id: number, dados: Partial<ProdutoDados>): Promise<Produto> {
    const atual = this.itens.get(id)!;
    const { materiais: _m, ...resto } = dados;
    return this.salvar({ ...atual, ...resto });
  }
}

export class EncomendaMemoria extends MemoriaRepository<Encomenda> implements IEncomendaRepository {
  async listar(filtro: FiltroEncomenda) {
    return paginar(
      [...this.itens.values()].filter(
        (e) =>
          (filtro.status === undefined || e.status === filtro.status) &&
          (filtro.clienteId === undefined || e.clienteId === filtro.clienteId),
      ),
      filtro,
    );
  }

  async criar(dados: EncomendaCriarDados): Promise<Encomenda> {
    return this.salvar({
      id: this.proximoId++,
      nomeCliente: dados.nomeCliente,
      telefone: dados.telefone,
      descricao: dados.descricao,
      consentimento: dados.consentimento,
      status: 'RECEBIDA',
      observacaoInterna: null,
      criadoEm: new Date(),
      produto: null,
      clienteId: dados.clienteId ?? null,
    });
  }

  async atualizar(id: number, dados: EncomendaAtualizarDados): Promise<Encomenda> {
    const atual = this.itens.get(id)!;
    return this.salvar({
      ...atual,
      status: dados.status ?? atual.status,
      observacaoInterna:
        dados.observacaoInterna === undefined ? atual.observacaoInterna : dados.observacaoInterna,
    });
  }
}

export class UsuarioMemoria
  extends MemoriaRepository<UsuarioComSenha>
  implements IUsuarioRepository
{
  /** movimentações registradas por usuário (os testes preenchem) */
  readonly movimentacoes = new Map<number, number>();
  /** contas excluídas que tinham histórico (saem de itens e ficam aqui) */
  readonly arquivados = new Map<number, UsuarioComSenha>();

  private semSenha({ senhaHash: _s, ...u }: UsuarioComSenha): Usuario {
    return u;
  }

  async contarMovimentacoes(id: number) {
    return this.movimentacoes.get(id) ?? 0;
  }

  async arquivar(id: number) {
    const u = this.itens.get(id);
    if (!u) return;
    this.itens.delete(id);
    this.arquivados.set(id, { ...u, ativo: false, email: `excluido-${id}@conta-excluida.local` });
  }

  async listar(filtro: FiltroUsuario) {
    return paginar(
      [...this.itens.values()]
        .filter((u) => filtro.perfil === undefined || u.perfil === filtro.perfil)
        .map((u) => this.semSenha(u)),
      filtro,
    );
  }

  override async buscarPorId(id: number): Promise<UsuarioComSenha | null> {
    return super.buscarPorId(id);
  }

  buscarPorIdComSenha(id: number) {
    return super.buscarPorId(id);
  }

  async buscarPorEmailComSenha(email: string) {
    return [...this.itens.values()].find((u) => u.email === email.toLowerCase()) ?? null;
  }

  async criar(dados: UsuarioCriarDados): Promise<Usuario> {
    const usuario = this.salvar({
      id: this.proximoId++,
      ...dados,
      email: dados.email.toLowerCase(),
      telefone: dados.telefone ?? null,
      ativo: true,
      criadoEm: new Date(),
    });
    return this.semSenha(usuario);
  }

  async atualizar(id: number, dados: UsuarioAtualizarDados): Promise<Usuario> {
    return this.semSenha(this.salvar({ ...this.itens.get(id)!, ...dados }));
  }

  async atualizarSenha(id: number, senhaHash: string): Promise<void> {
    this.itens.get(id)!.senhaHash = senhaHash;
  }

  async contarAdminsAtivos(): Promise<number> {
    return [...this.itens.values()].filter((u) => u.perfil === 'ADMIN' && u.ativo).length;
  }
}

/** "Hash" previsível, só para os testes. */
export class HasherFalso implements IPasswordHasher {
  async gerarHash(senha: string) {
    return `hash:${senha}`;
  }

  async comparar(senha: string, hash: string) {
    return hash === `hash:${senha}`;
  }
}

export class TokenFalso implements ITokenService {
  gerar(usuario: UsuarioAutenticado) {
    return `token:${usuario.id}`;
  }

  verificar(token: string): UsuarioAutenticado {
    return { id: Number(token.split(':')[1]), nome: '', email: '', perfil: 'OPERADOR' };
  }
}

export const ADMIN: UsuarioAutenticado = {
  id: 1,
  nome: 'Admin',
  email: 'admin@teste',
  perfil: 'ADMIN',
};
export const OPERADOR: UsuarioAutenticado = {
  id: 2,
  nome: 'Operador',
  email: 'operador@teste',
  perfil: 'OPERADOR',
};
