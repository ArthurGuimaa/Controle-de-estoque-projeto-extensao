# Diagrama de classes

Os diagramas usam [Mermaid](https://mermaid.js.org/) e aparecem desenhados direto no GitHub.

## 1. Domínio: operações de estoque (classe abstrata + polimorfismo)

```mermaid
classDiagram
  class OperacaoEstoque {
    <<abstract>>
    +tipo: TipoMovimentacao
    +quantidade: number
    +motivo?: string
    +aplicar(material: SaldoMaterial) number
    +permitidaPara(perfil: Perfil) boolean
    #validar() void
    #calcularNovoSaldo(material)* number
  }
  class EntradaEstoque {
    +tipo = ENTRADA
    #calcularNovoSaldo(material) number
  }
  class SaidaEstoque {
    +tipo = SAIDA
    #calcularNovoSaldo(material) number
  }
  class AjusteEstoque {
    +tipo = AJUSTE
    +permitidaPara(perfil) boolean
    #validar() void
    #calcularNovoSaldo() number
  }
  OperacaoEstoque <|-- EntradaEstoque
  OperacaoEstoque <|-- SaidaEstoque
  OperacaoEstoque <|-- AjusteEstoque
  SaidaEstoque ..> EstoqueInsuficienteError : lança
```

- `EntradaEstoque` soma ao saldo; `SaidaEstoque` subtrai e não deixa ficar negativo; `AjusteEstoque` define o saldo (inventário), exige motivo e só pode ser feito pelo perfil ADMIN.
- A função `criarOperacaoEstoque(tipo, quantidade, motivo)` é uma fábrica que devolve a subclasse certa.

## 2. Erros de domínio

```mermaid
classDiagram
  class DomainError {
    <<abstract>>
    +statusCode: number
    +detalhes?: unknown
  }
  DomainError <|-- ValidacaoError : 400
  DomainError <|-- NaoAutenticadoError : 401
  DomainError <|-- AcessoNegadoError : 403
  DomainError <|-- NaoEncontradoError : 404
  DomainError <|-- ConflitoError : 409
  DomainError <|-- RegraDeNegocioError : 422
  RegraDeNegocioError <|-- EstoqueInsuficienteError
```

O middleware `tratarErros` usa `erro.statusCode` de forma polimórfica para montar a resposta HTTP.

## 3. Camadas da API (rotas → controladores → serviços → repositórios)

```mermaid
classDiagram
  direction LR
  class IRepository~T, TCriar, TAtualizar, TFiltro~ {
    <<interface>>
    +listar(filtro) Promise~PaginatedResult~T~~
    +buscarPorId(id) Promise~T | null~
    +criar(dados) Promise~T~
    +atualizar(id, dados) Promise~T~
    +remover(id) Promise~void~
  }
  class PaginatedResult~T~ {
    +itens: T[]
    +total: number
    +pagina: number
    +porPagina: number
    +totalPaginas: number
    +map(fn) PaginatedResult~U~
  }
  class IMaterialRepository {
    <<interface>>
    +buscarParaAtualizar(id)
    +atualizarQuantidade(id, qtd)
  }
  class IUnitOfWork {
    <<interface>>
    +executar(trabalho) Promise~T~
  }
  class PrismaMaterialRepository
  class PrismaUnitOfWork
  class MaterialController
  class MaterialService {
    -materiais: IMaterialRepository
    -categorias: ICategoriaRepository
    -fornecedores: IFornecedorRepository
    -unitOfWork: IUnitOfWork
  }
  class MovimentacaoService {
    -movimentacoes: IMovimentacaoRepository
    -unitOfWork: IUnitOfWork
    +registrar(dados, usuario)
  }
  class ProdutoService {
    +registrarProducao(produtoId, pecas, usuario)
  }

  IRepository <|-- IMaterialRepository
  IMaterialRepository <|.. PrismaMaterialRepository
  IUnitOfWork <|.. PrismaUnitOfWork
  MaterialController --> MaterialService
  MaterialService --> IMaterialRepository
  MaterialService --> IUnitOfWork
  MovimentacaoService --> IUnitOfWork
  ProdutoService --> IUnitOfWork
  IRepository ..> PaginatedResult
```

- Todas as dependências são recebidas **pelo construtor** e montadas em `backend/src/container.ts`.
- Nos testes, os serviços recebem repositórios **em memória** (`backend/tests/fakes.ts`) no lugar dos do Prisma.
- Os mesmos padrões valem para usuários, categorias, fornecedores, produtos, encomendas e relatórios.

## 4. Modelo de dados (Prisma)

```mermaid
erDiagram
  Usuario ||--o{ Movimentacao : registra
  Categoria ||--o{ Material : agrupa
  Material ||--o{ Movimentacao : tem
  Material }o--o{ Fornecedor : "fornecido por (N:N)"
  Produto ||--o{ ProdutoMaterial : "ficha técnica"
  Material ||--o{ ProdutoMaterial : "usado em"
  Produto ||--o{ Encomenda : "pedido de"
  Produto ||--o{ Movimentacao : "produção"

  Usuario { int id string nome string email string senhaHash Perfil perfil boolean ativo }
  Categoria { int id string nome string descricao }
  Fornecedor { int id string nome string telefone string email }
  Material { int id string nome string cor UnidadeMedida unidade decimal quantidade decimal estoqueMinimo decimal custoUnitario boolean ativo }
  Movimentacao { int id TipoMovimentacao tipo decimal quantidade decimal saldoAnterior decimal saldoPosterior string motivo }
  Produto { int id string nome decimal preco boolean visivelPublico }
  ProdutoMaterial { int produtoId int materialId decimal quantidade }
  Encomenda { int id string nomeCliente string telefone string descricao StatusEncomenda status boolean consentimento }
```
