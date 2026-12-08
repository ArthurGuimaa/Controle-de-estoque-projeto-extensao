# Caminho de uma requisição: do clique até o banco de dados

Este documento mostra, camada por camada, o caminho que uma requisição percorre no sistema: começa numa tela React, passa pela API Express e chega ao PostgreSQL pelo Prisma. Depois a resposta faz o caminho de volta.

Exemplo usado do começo ao fim: **registrar uma saída de material** (`POST /api/movimentacoes`), porque passa por todas as camadas, inclusive login, permissão e transação. No fim há um resumo do **login** (`POST /api/auth/login`), que é a requisição que gera o token usado em todas as outras.

---

## Visão geral

```
┌──────────────────────── NAVEGADOR (frontend/) ────────────────────────┐
│ 1. Tela / componente React  (FormMovimentacao.tsx)                    │
│ 2. Hook useFormulario       (valida com Zod no próprio navegador)     │
│ 3. Cliente HTTP api/client.ts (fetch + Authorization: Bearer <token>) │
└───────────────────────────────────┬───────────────────────────────────┘
                                    │ HTTP  POST /api/movimentacoes
┌───────────────────────────────────▼───────────────────────────────────┐
│ 4. Proxy: Vite (dev) ou nginx (Docker) → http://localhost:3333/api    │
└───────────────────────────────────┬───────────────────────────────────┘
┌──────────────────────── API (backend/src/) ───────────────────────────┐
│ 5. server.ts → app.ts   helmet · cors · express.json                  │
│ 6. routes/index.ts      escolhe a rota e encadeia os middlewares      │
│ 7. middlewares          autenticar (JWT + banco) → autorizar (perfil) │
│ 8. Controller           valida o corpo com Zod (validators/)          │
│ 9. Service              regras de negócio (domain/)                   │
│10. Unit of Work         abre a transação                              │
│11. Repository Prisma    traduz para comandos do Prisma                │
└───────────────────────────────────┬───────────────────────────────────┘
                                    │ SQL (Prisma Client)
┌───────────────────────────────────▼───────────────────────────────────┐
│12. PostgreSQL           tabelas Material e Movimentacao               │
└───────────────────────────────────────────────────────────────────────┘
        ▲ a resposta (JSON) volta pelo mesmo caminho
        ▲ qualquer erro em qualquer camada cai no middleware tratarErros
```

---

## 1. Tela React (o clique)

**Arquivo:** `frontend/src/components/FormMovimentacao.tsx`

- A pessoa abre um material, escolhe **Saída**, digita a quantidade e clica em salvar.
- O `onSubmit` do formulário chama `form.enviar(...)` e, dentro dele, `api.post('/movimentacoes', { materialId, tipo, quantidade, motivo })`.

## 2. Validação no navegador

**Arquivos:** `frontend/src/hooks/useFormulario.ts`, `frontend/src/utils/esquemas.ts`

- `useFormulario` roda o esquema **Zod** do front antes de mandar qualquer coisa.
- Se algum campo estiver errado (ex.: quantidade vazia), a mensagem aparece embaixo do campo e **a requisição nem sai do navegador**.
- Se a API devolver erro depois, o mesmo hook mostra a mensagem geral e os erros por campo (`ApiError.errosPorCampo`).

## 3. Cliente HTTP (fetch + token)

**Arquivo:** `frontend/src/api/client.ts`

- Monta a URL: `VITE_API_URL` (padrão `/api`) + caminho + parâmetros de busca.
- Lê o token salvo no `localStorage` (chave `estoque-costura:token`) e coloca no cabeçalho `Authorization: Bearer <token>`.
- Envia o corpo como JSON (`Content-Type: application/json`).
- Na volta:
  - `204` → não há corpo;
  - erro → lança `ApiError` com a mensagem do campo `erro` da API;
  - `401` com token → chama `aoExpirarSessao()`, que o `AuthContext` usa para deslogar e mandar para o login;
  - sem resposta (servidor fora) → `ApiError` com status `0` e "Não foi possível falar com o servidor".

## 4. Proxy até a API

**Arquivos:** `frontend/vite.config.ts`, `frontend/nginx.conf`

| Ambiente | Quem repassa `/api` | Para onde |
| --- | --- | --- |
| Desenvolvimento (`npm run dev`) | servidor do Vite | `http://localhost:3333` |
| Docker | nginx do container do front | `http://api:3333/api/` |
| Nuvem (Vercel/Netlify + Render) | ninguém: `VITE_API_URL` já aponta para a API | `https://SUA-API.onrender.com/api` (liberado no `CORS_ORIGIN`) |

## 5. Entrada no Express

**Arquivos:** `backend/src/server.ts`, `backend/src/app.ts`, `backend/src/config/env.ts`

- `server.ts` sobe o app na porta `PORT` (3333) e, na partida, testa o banco com `SELECT 1` só para avisar no terminal se ele estiver desligado.
- `env.ts` valida o `.env` com Zod na partida (`DATABASE_URL`, `JWT_SECRET` com 16+ caracteres etc.). Se faltar algo, a API nem sobe.
- `app.ts` aplica, em ordem, a todas as requisições:
  1. `helmet()`: cabeçalhos de segurança;
  2. `cors(...)`: só aceita chamadas do endereço do site (`CORS_ORIGIN`);
  3. `express.json({ limit: '100kb' })`: transforma o corpo JSON em `req.body`;
  4. `app.use('/api', criarRotas(criarContainer()))`: entrega para o roteador;
  5. `rotaNaoEncontrada` (404) e `tratarErros` no final.

## 6. Container (injeção de dependência)

**Arquivo:** `backend/src/container.ts`

Não faz parte de cada requisição: roda **uma vez**, quando a API sobe. Monta todas as peças pelo construtor, de baixo para cima:

```
PrismaClient ─┬─> PrismaMaterialRepository, PrismaMovimentacaoRepository, ... (repositórios)
              └─> PrismaUnitOfWork (transações)
repositórios + UnitOfWork ─> MovimentacaoService, AuthService, ...       (serviços)
serviços ─> MovimentacaoController, AuthController, ...                  (controllers)
controllers ─> criarRotas(...)                                            (rotas)
```

Por isso cada camada só conhece a **interface** da camada de baixo (`IMovimentacaoRepository`, `IUnitOfWork`), e os testes trocam os repositórios Prisma por repositórios em memória (`backend/tests/fakes.ts`).

## 7. Rota e middlewares de acesso

**Arquivos:** `backend/src/routes/index.ts`, `backend/src/middlewares/autenticacao.ts`, `backend/src/services/AuthService.ts`

A rota é declarada assim:

```ts
api.post('/movimentacoes', logado, todos, c.movimentacoes.registrar);
```

O Express executa a cadeia da esquerda para a direita:

1. **`logado`** = `autenticar(authService)`
   - lê `Authorization: Bearer <token>`; se não tiver → `NaoAutenticadoError` (401);
   - `JwtTokenService.verificar` confere assinatura e validade do JWT;
   - `AuthService.autenticar` **vai ao banco** (`usuarios.buscarPorId`) para conferir se o usuário ainda existe e está ativo;
   - grava o resultado em `req.usuario` (`{ id, nome, email, perfil }`).
2. **`todos`** = `autorizar(ADMIN, OPERADOR)`
   - se `req.usuario.perfil` não estiver na lista → `AcessoNegadoError` (403). É aqui que uma conta de **cliente** é barrada.
3. **`c.movimentacoes.registrar`**: o controller.

Rotas de login, cadastro e pedidos têm antes um **limitador de tentativas** (`express-rate-limit`, janela de 15 minutos).

## 8. Controller

**Arquivos:** `backend/src/controllers/MovimentacaoController.ts`, `backend/src/validators/esquemas.ts`

```ts
registrar = async (req, res) => {
  const dados = esquemas.validar(esquemas.movimentacao, req.body);
  res.status(201).json(await this.service.registrar(dados, usuarioLogado(req)));
};
```

- **Valida de novo no servidor** com Zod (nunca confia só no front). Se falhar → `ValidacaoError` (400) com a lista `detalhes: [{ campo, mensagem }]`.
- Pega o usuário logado de `req.usuario`.
- Chama o serviço e devolve `201 Created` com a movimentação em JSON.
- O controller **não tem regra de negócio** nem fala com o banco.

## 9. Service (regras de negócio)

**Arquivos:** `backend/src/services/MovimentacaoService.ts`, `backend/src/domain/estoque/OperacaoEstoque.ts`

1. `criarOperacaoEstoque(tipo, quantidade, motivo)` cria a subclasse certa (polimorfismo):
   - `EntradaEstoque` soma; `SaidaEstoque` subtrai e não deixa ficar negativo; `AjusteEstoque` define o saldo e exige motivo.
2. `operacao.permitidaPara(usuario.perfil)`: ajuste só para `ADMIN` → senão `AcessoNegadoError` (403).
3. `unitOfWork.executar(...)` abre a transação e chama `aplicarOperacao`.

## 10. Transação (Unit of Work)

**Arquivos:** `backend/src/repositories/prisma/PrismaUnitOfWork.ts`, `backend/src/services/aplicarOperacao.ts`

- `PrismaUnitOfWork.executar` chama `prisma.$transaction(tx => ...)` e entrega repositórios **criados com o `tx`**, para que todos os comandos rodem dentro da mesma transação.
- Dentro dela, `aplicarOperacao`:
  1. `materiais.buscarParaAtualizar(id)` → trava a linha do material (`SELECT ... FOR UPDATE`), para duas pessoas não mexerem no mesmo saldo ao mesmo tempo;
  2. confere se o material existe e está ativo (`NaoEncontradoError` 404 / `RegraDeNegocioError` 422);
  3. `operacao.aplicar(material)` calcula o novo saldo (aqui pode surgir `EstoqueInsuficienteError`, 422);
  4. `materiais.atualizarQuantidade(id, novoSaldo)` grava o saldo;
  5. `movimentacoes.criar(...)` grava o histórico com saldo anterior, saldo posterior, motivo e quem fez.
- Se **qualquer** passo lançar erro, o Prisma faz **rollback**: nada fica gravado pela metade. O mesmo mecanismo é usado na produção de peças (`ProdutoService.registrarProducao`), que dá baixa em vários materiais de uma vez.

## 11. Repository Prisma

**Arquivos:** `backend/src/repositories/prisma/PrismaMaterialRepository.ts`, `PrismaMovimentacaoRepository.ts`, `cliente.ts`

- Implementam as interfaces de `backend/src/repositories/interfaces/` e são a **única camada que conhece o Prisma**.
- Traduzem a chamada para o Prisma Client:
  - `this.db.$queryRaw\`SELECT id FROM "Material" WHERE id = ${id} FOR UPDATE\``
  - `this.db.material.update({ where: { id }, data: { quantidade } })`
  - `this.db.movimentacao.create({ data, include: { material, usuario } })`
- Convertem o resultado do banco para as entidades do domínio (ex.: `Decimal` do Prisma → `number`, e nunca devolvem `senhaHash`).
- `cliente.ts` exporta a instância única do `PrismaClient`, que lê o `DATABASE_URL`.

## 12. Banco de dados (PostgreSQL)

**Arquivos:** `backend/prisma/schema.prisma`, `backend/prisma/migrations/`

- O Prisma Client gera o SQL e o envia ao PostgreSQL (porta `5433` no banco local embutido).
- Nesse exemplo são tocadas as tabelas `Usuario` (na autenticação), `Material` (saldo) e `Movimentacao` (histórico, com chaves estrangeiras para `Material`, `Usuario` e, se for produção, `Produto`).
- A estrutura das tabelas vem das **migrations** versionadas, aplicadas com `npx prisma migrate deploy`.

---

## A volta: resposta e erros

### Deu certo

```
PostgreSQL → Repository (mapeia para entidade) → transação faz COMMIT → Service
  → Controller: res.status(201).json(movimentacao) → Express → proxy → fetch
  → api/client.ts devolve o objeto → FormMovimentacao limpa o formulário e atualiza a tela
```

### Deu erro (em qualquer camada)

Como a API usa **Express 5**, um erro lançado dentro de um middleware ou controller `async` vai direto para o `tratarErros` (`backend/src/middlewares/erros.ts`), que monta a resposta:

| Origem do erro | Status | Exemplo |
| --- | --- | --- |
| `ValidacaoError` | 400 | Quantidade vazia ou negativa |
| `NaoAutenticadoError` | 401 | Sem token, token expirado, usuário desativado |
| `AcessoNegadoError` | 403 | Operador tentando fazer ajuste; cliente na área interna |
| `NaoEncontradoError` / Prisma `P2025` | 404 | Material que não existe |
| `ConflitoError` / Prisma `P2002`, `P2003` | 409 | E-mail repetido; registro ligado a outros dados |
| `RegraDeNegocioError` / `EstoqueInsuficienteError` | 422 | Saída maior que o saldo |
| Limitador de tentativas | 429 | Muitos logins em 15 minutos |
| Prisma sem conexão (`P1001`...) ou sem tabelas (`P2021`) | 503 | Banco desligado ou migrations não aplicadas |
| Qualquer outro | 500 | Erro inesperado (detalhe só no terminal da API) |

As classes de erro de domínio carregam o próprio `statusCode` (`backend/src/domain/erros.ts`), então o middleware só precisa ler `erro.statusCode`: é polimorfismo. A resposta sempre tem o formato `{ "erro": "mensagem", "detalhes": [...] }`, que o `client.ts` transforma em `ApiError` e o `useFormulario` mostra na tela.

---

## Resumo do login (`POST /api/auth/login`)

É a requisição que **cria** o token usado em todas as outras.

1. **Tela** `frontend/src/pages/Login.tsx`: valida e-mail e senha com Zod e chama `entrar(email, senha)` do `AuthContext`.
2. **AuthContext** `frontend/src/contexts/AuthContext.tsx`: `api.post('/auth/login', { email, senha })` (ainda sem token).
3. **Rota**: `api.post('/auth/login', limitar(20, ...), c.auth.login)`. Não tem `logado`: é pública, mas com limite de 20 tentativas a cada 15 minutos.
4. **AuthController.login**: valida o corpo com `esquemas.login` e chama `authService.login`.
5. **AuthService.login**:
   - `usuarios.buscarPorEmailComSenha(email)`;
   - `hasher.comparar(senha, senhaHash)` com **bcrypt**;
   - e-mail ou senha errados → mesma mensagem (401) "E-mail ou senha incorretos.";
   - usuário desativado → 401;
   - tudo certo → `tokens.gerar(usuario)` cria o **JWT** (id, nome, e-mail, perfil; validade `JWT_EXPIRES_IN`).
6. **PrismaUsuarioRepository**: `prisma.usuario.findUnique({ where: { email } })` (e-mail sempre em minúsculas) → tabela `Usuario` no PostgreSQL.
7. **Volta**: `{ token, usuario }` (sem `senhaHash`). O `AuthContext` salva o token e o usuário no `localStorage`, e o `Login.tsx` redireciona com `destinoAposEntrar`: cliente → vitrine `/`, equipe → `/painel` (ou a página que a pessoa tentou abrir antes, se o perfil permitir).
8. **Próximas requisições**: o `client.ts` manda o token no cabeçalho, e o middleware `autenticar` do passo 7 confere token e usuário no banco a cada chamada.

O **cadastro de cliente** (`POST /api/auth/cadastro`) segue o mesmo caminho, mas o `AuthService.cadastrarCliente` cria o usuário sempre com perfil `CLIENTE` (senha em hash bcrypt) e já devolve o token.

---

## Onde fica cada camada

| Camada | Pasta / arquivo | Responsabilidade |
| --- | --- | --- |
| Tela | `frontend/src/pages`, `frontend/src/components` | Mostrar dados e capturar ações |
| Validação no front | `frontend/src/utils/esquemas.ts`, `hooks/useFormulario.ts` | Barrar dados inválidos antes de enviar |
| Sessão | `frontend/src/contexts/AuthContext.tsx`, `components/RotaProtegida.tsx` | Guardar token, proteger telas |
| Cliente HTTP | `frontend/src/api/client.ts` | `fetch`, token, conversão de erros |
| Configuração da API | `backend/src/app.ts`, `config/env.ts`, `server.ts` | Middlewares globais e `.env` |
| Montagem | `backend/src/container.ts` | Injeção de dependência |
| Rotas | `backend/src/routes/index.ts` | URL → middlewares → controller |
| Acesso | `backend/src/middlewares/autenticacao.ts` | Token (401) e perfil (403) |
| Controllers | `backend/src/controllers` | HTTP + validação Zod |
| Services | `backend/src/services` | Regras de negócio |
| Domínio | `backend/src/domain` | Entidades, erros, operações de estoque |
| Repositórios | `backend/src/repositories` | Interfaces e implementação Prisma |
| Banco | `backend/prisma` | Schema, migrations, seed |
| Erros | `backend/src/middlewares/erros.ts` | Erro → status HTTP + JSON |
