# 🧵 Controle de Estoque para Ateliê de Costura

Aplicação web para uma **costureira** organizar o estoque do ateliê (tecidos, linhas, aviamentos, embalagens), registrar a produção de peças com baixa automática dos materiais, receber **encomendas pela internet** e acompanhar relatórios.

Projeto de Extensão da disciplina **Programação Orientada a Objetos III** (Engenharia de Software, UNIFAN), feito com **TypeScript, React e Prisma**.

> O **front-end** e o **back-end** ficam em pastas separadas: [`frontend/`](frontend) (React) e [`backend/`](backend) (API REST).

---

## Sumário

1. [Funcionalidades](#funcionalidades)
2. [Tecnologias](#tecnologias)
3. [Estrutura do projeto](#estrutura-do-projeto)
4. [Como rodar no computador (passo a passo)](#como-rodar-no-computador-passo-a-passo)
5. [Usuários de teste](#usuários-de-teste)
6. [Login e controle de acesso](#login-e-controle-de-acesso)
7. [Comandos úteis](#comandos-úteis)
8. [Manual do usuário](#manual-do-usuário)
9. [Backup do banco](#backup-do-banco)
10. [Publicação](#publicação)
11. [Telas do site](#telas-do-site)
12. [Rotas da API](#rotas-da-api)
13. [Caminho de uma requisição até o banco](#caminho-de-uma-requisição-até-o-banco)
14. [Requisitos da proposta × onde estão no código](#requisitos-da-proposta--onde-estão-no-código)

---

## Funcionalidades

**Área interna (com login)**

- Cadastro de **materiais** com categoria, cor, unidade (metro, carretel, unidade...), estoque mínimo, custo e fornecedores.
- **Movimentações**: entrada (compra), saída (uso) e ajuste de inventário, com histórico de saldo antes/depois e quem fez.
- Aviso de **estoque baixo** (material no mínimo ou abaixo dele).
- **Produtos** com **ficha técnica** (materiais usados em uma peça). Ao registrar a produção de N peças, o sistema dá baixa em todos os materiais **numa única transação**: se faltar um, nada é baixado.
- **Encomendas** feitas pelos clientes na vitrine, com fluxo de situação: Recebida → Em produção → Pronta → Entregue (ou Cancelada).
- **Relatórios**: dinheiro parado no estoque por categoria, materiais mais usados no período (com custo estimado) e **pedidos recebidos pela página pública por mês** (indicador do Relatório de Extensão).
- **Usuários** da equipe com dois perfis, **Administrador(a)** e **Operador(a)**, e as **contas de cliente** criadas na vitrine (filtro por perfil na tela de usuários).
- Listagens com **busca e paginação**; layout que funciona no **celular**.

**Vitrine (página pública)**

- Catálogo de peças e serviços do ateliê, com **busca** e paginação: **aberto a todos, sem login**.
- **Criar conta de cliente** (nome, e-mail, telefone e senha), com **aviso de privacidade (LGPD)** e aceite obrigatório.
- **Fazer pedido exige entrar com a conta de cliente**: o formulário usa o nome e o telefone da conta e oferece a lista de **modelos/serviços** (com preço).
- **Meus pedidos**: o cliente logado vê todos os pedidos dele e a situação de cada um (sem as observações internas da equipe).
- **Minha conta** do cliente (`/conta`): dados da conta e troca de senha.
- Um login só para todos: o cliente volta para a **vitrine** e a equipe vai para a área interna. **Contas de cliente nunca entram na área interna**, nem pelas telas nem pela API.

**Ajuda**

- Página **Ajuda** na área interna com o manual do usuário (dá para imprimir para a oficina de capacitação).

## Tecnologias

| Parte | Tecnologias |
| --- | --- |
| Back-end | Node.js, TypeScript (strict), Express 5, Prisma 6, PostgreSQL, Zod, bcryptjs, JWT (jsonwebtoken), Helmet, express-rate-limit |
| Front-end | React 19, TypeScript (strict), React Router 7, Vite, Zod |
| Qualidade | Vitest, Testing Library (componentes React), ESLint, Prettier |
| Publicação | Docker / docker-compose, ou Render (API + PostgreSQL) e Vercel/Netlify (site) |

## Estrutura do projeto

```
.
├── backend/                  # API REST (Express + Prisma)
│   ├── prisma/
│   │   ├── schema.prisma     # 8 models, relacionamentos 1:N e N:N
│   │   ├── migrations/       # migrations versionadas
│   │   └── seed.ts           # dados fictícios
│   ├── scripts/              # banco local, backup e restauração
│   ├── src/
│   │   ├── domain/           # entidades, erros de domínio, operações de estoque, PaginatedResult<T>
│   │   ├── repositories/
│   │   │   ├── interfaces/   # IRepository<T> e interfaces de cada repositório
│   │   │   └── prisma/       # implementações com Prisma (+ Unit of Work / transação)
│   │   ├── services/         # regras de negócio
│   │   ├── controllers/      # recebem a requisição e chamam os serviços
│   │   ├── routes/           # rotas e permissões por perfil
│   │   ├── middlewares/      # autenticação, perfis e tratamento de erros
│   │   ├── validators/       # esquemas Zod
│   │   ├── infra/            # hash de senha e tokens
│   │   └── container.ts      # injeção de dependência (monta tudo pelo construtor)
│   └── tests/                # testes das regras de negócio (Vitest)
├── frontend/                 # interface React
│   └── src/
│       ├── api/              # cliente HTTP (fetch + token) e tipos
│       ├── components/       # componentes reutilizáveis (RotaProtegida, LimiteDeErro, modal, formulários...)
│       ├── contexts/         # contexto de autenticação (login, cadastro, sair, sessão salva)
│       ├── hooks/            # hooks próprios (useListaPaginada, useFormulario, useRecurso, useDebounce,
│       │                     #   useAuth, useConfirmacao, useTitulo)
│       ├── pages/            # telas (Login e área interna; pages/publico para a vitrine e a conta do cliente)
│       └── utils/            # validação dos formulários, formatação e destino após o login
├── docs/
│   ├── diagrama-de-classes.md
│   └── caminho-da-requisicao.md  # passo a passo de uma requisição, do clique até o banco
├── docker-compose.yml
└── scripts/                  # backup quando roda no Docker
```

---

## Como rodar no computador (passo a passo)

### Pré-requisitos

- **Node.js 20 ou mais novo** ([nodejs.org](https://nodejs.org)). Confira com `node -v`.
- Não é preciso instalar o PostgreSQL: o projeto sobe um **PostgreSQL local embutido** sozinho.

### Jeito fácil: um comando só

Na pasta do projeto (a que tem este README), rode:

```powershell
npm run dev
```

Esse comando faz tudo, em **um terminal**:

1. cria os arquivos `backend/.env` e `frontend/.env` a partir dos exemplos (com um `JWT_SECRET` aleatório);
2. instala as dependências na primeira vez;
3. liga o banco local (porta 5433), aplica as migrations e, se o banco estiver vazio, coloca os dados fictícios;
4. sobe a API (`http://localhost:3333/api`) e o site.

Quando aparecer **"Tudo pronto!"**, abra **http://localhost:5173**. Para parar, pressione `Ctrl + C` e espere o banco desligar.

> ⚠️ Se aparecer **"O banco de dados não está respondendo"** ou **"O servidor não está respondendo"** no site, é porque a API ou o banco não estão ligados. Pare tudo e rode de novo `npm run dev` na pasta do projeto.

### Jeito manual (3 terminais)

Útil para entender as partes ou usar um PostgreSQL próprio.

Terminal 1 (pasta `backend`): instale, crie o `.env` (troque o `JWT_SECRET`) e suba o banco **deixando o terminal aberto**:

```powershell
cd backend
```

```powershell
npm install
```

```powershell
Copy-Item .env.example .env
```

```powershell
npm run db:local
```

Terminal 2 (pasta `backend`): tabelas, dados de exemplo e API:

```powershell
npx prisma migrate deploy
```

```powershell
npm run db:seed
```

```powershell
npm run dev
```

> Usando um PostgreSQL próprio? Pule o `npm run db:local` e coloque o endereço dele no `DATABASE_URL` do `.env`.

Terminal 3 (pasta `frontend`):

```powershell
cd frontend
```

```powershell
npm install
```

```powershell
Copy-Item .env.example .env
```

```powershell
npm run dev
```

Abra **http://localhost:5173**. No `frontend/.env` dá para mudar o nome e o contato do ateliê que aparecem na página pública.

### Para parar

Pressione `Ctrl + C` em cada terminal (no do banco, espere a mensagem "Parando o PostgreSQL local...").

---

## Usuários de teste

Criados pelo `npm run db:seed` a partir das variáveis `SEED_*` do `backend/.env`:

| Perfil | E-mail | Senha provisória |
| --- | --- | --- |
| Administrador(a) | `admin@atelie.local` | a de `SEED_ADMIN_SENHA` (padrão do exemplo: `Trocar@123`) |
| Operador(a) | `operador@atelie.local` | a de `SEED_OPERADOR_SENHA` (padrão do exemplo: `Trocar@123`) |
| Cliente (vitrine) | `cliente@atelie.local` (ou `SEED_CLIENTE_EMAIL`) | a de `SEED_CLIENTE_SENHA`; se não existir no `.env`, a mesma do operador |

O cliente de exemplo já tem dois pedidos (um em produção e um pronto) para testar *Meus pedidos*.

⚠️ São **senhas provisórias**: troque em **Minha conta** no primeiro acesso. Todos os dados do seed são **fictícios**.

## Login e controle de acesso

O sistema tem **uma tela de login só** (`/login`) para todo mundo. Depois de entrar, cada perfil vai para o seu lugar:

| Perfil | Para onde vai depois do login | Pode abrir |
| --- | --- | --- |
| Administrador(a) / Operador(a) | `/painel` (área interna) | Área interna (algumas telas só para admin) e `/minha-conta` |
| Cliente | `/` (vitrine) | Vitrine, `/meus-pedidos` e `/conta` |

Se a pessoa tentou abrir uma página protegida antes de entrar, o login a leva de volta para essa página (desde que o perfil dela possa vê-la). Quem não tem conta clica em **Criar minha conta** (`/cadastro`): a conta nasce sempre como **CLIENTE** e já sai logada.

Como funciona por dentro:

- **Senha:** guardada só como hash **bcrypt** (`backend/src/infra/seguranca.ts`). Para e-mail ou senha errados a mensagem é a mesma, para não revelar quais e-mails existem.
- **Token:** o login devolve um **JWT** (validade em `JWT_EXPIRES_IN`, padrão `8h`) com id, nome, e-mail e perfil. O site guarda o token no `localStorage` e o envia em toda chamada no cabeçalho `Authorization: Bearer <token>`.
- **Em cada requisição** o middleware `autenticar` confere a assinatura do token **e** busca o usuário no banco: usuário desativado perde o acesso na hora, mesmo com token válido. Depois, `autorizar(...)` libera a rota só para os perfis permitidos (`backend/src/routes/index.ts`).
- **No site**, o `AuthContext` confirma o token com `GET /api/auth/eu` ao abrir a página e o componente `RotaProtegida` redireciona quem não está logado (ou não tem o perfil). Se a API responder `401`, a sessão é encerrada e a pessoa volta para o login. Se a API estiver fora do ar, a sessão **não** é perdida.
- **Proteções extras:** limite de tentativas a cada 15 minutos (20 logins, 10 cadastros e 10 pedidos por conexão), cabeçalhos de segurança com **Helmet**, CORS só para o endereço do site (`CORS_ORIGIN`) e corpo das requisições limitado a 100 kB.
- **Contas de cliente nunca entram na área interna**: as rotas da equipe exigem `ADMIN` ou `OPERADOR` tanto no site quanto na API.

## Comandos úteis

Back-end (`cd backend`):

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Sobe a API em modo de desenvolvimento |
| `npm run db:local` | Sobe o PostgreSQL local embutido |
| `npm run db:migrate` | Cria uma nova migration depois de mudar o `schema.prisma` |
| `npm run db:seed` | Apaga os dados e recria os dados fictícios |
| `npm run db:backup` | Faz um backup do banco (veja abaixo) |
| `npm run criar-admin` | Cria um administrador sem apagar dados (use `ADMIN_EMAIL`, `ADMIN_SENHA` e `ADMIN_NOME`) |
| `npm run db:studio` | Abre o Prisma Studio para ver as tabelas |
| `npm test` | Roda os testes automatizados |
| `npm run lint` / `npm run format` | ESLint / Prettier |
| `npm run build` e `npm start` | Gera e roda a versão de produção |

Front-end (`cd frontend`): `npm run dev`, `npm run build`, `npm test`, `npm run lint`, `npm run format`.

Na pasta do projeto: `npm run dev` (sobe tudo), `npm test` (testes das duas partes), `npm run lint` e `npm run build`.

---

## Manual do usuário

### Perfis de acesso

| O que dá para fazer | Administrador(a) | Operador(a) | Cliente |
| --- | :---: | :---: | :---: |
| Ver a vitrine (catálogo) | ✅ | ✅ | ✅ (e sem login) |
| **Fazer pedidos** e ver **Meus pedidos** | ❌ | ❌ | ✅ |
| Entrar na **área interna** | ✅ | ✅ | ❌ |
| Ver painel, materiais, produtos, categorias e fornecedores | ✅ | ✅ | ❌ |
| Registrar **entrada** e **saída** de material | ✅ | ✅ | ❌ |
| Registrar **produção** de peças | ✅ | ✅ | ❌ |
| Atualizar a situação das **encomendas** | ✅ | ✅ | ❌ |
| Fazer **ajuste** de estoque (inventário) | ✅ | ❌ | ❌ |
| Cadastrar, editar e excluir materiais, produtos, categorias e fornecedores | ✅ | ❌ | ❌ |
| Ver **relatórios** de valor e consumo | ✅ | ❌ | ❌ |
| Excluir encomendas (ex.: cliente pediu para apagar os dados) | ✅ | ❌ | ❌ |
| Gerenciar **usuários** (equipe e clientes) | ✅ | ❌ | ❌ |

### Tarefas do dia a dia

1. **Comprei material** → *Materiais* → clique no material → *Registrar movimentação* → **Entrada** → informe a quantidade (pode usar vírgula, ex.: `2,5`) e o motivo.
2. **Usei material numa peça avulsa** → mesmo caminho, escolhendo **Saída**. O sistema não deixa tirar mais do que existe.
3. **Terminei peças de um modelo** → *Produtos* → **Registrar produção** → informe quantas peças. A baixa de todos os materiais da ficha técnica é feita de uma vez.
4. **Contei a prateleira e o número não bate** (só administrador) → no material, escolha **Ajuste**, informe o saldo contado e o motivo.
5. **O que preciso comprar?** → o *Painel* mostra os materiais em estoque baixo. Em *Materiais*, marque **Só estoque baixo**.
6. **Chegou um pedido pelo site** → *Encomendas* → **Atualizar** para mudar a situação e anotar uma observação interna. O cliente acompanha essa situação em **Meus pedidos**, entrando com a conta dele na vitrine.
7. **Novo modelo** (administrador) → *Produtos* → **+ Novo produto** → preencha os dados e monte a **ficha técnica** (materiais usados em UMA peça). Desmarque "Mostrar na página pública" se não quiser exibir no site.
8. **Nova funcionária** (administrador) → *Usuários* → **+ Novo usuário** com uma senha provisória. Ela troca a senha em *Minha conta*.

### Página pública

O endereço principal do site (ex.: `http://localhost:5173/`) é a vitrine que o ateliê pode divulgar: qualquer pessoa vê o catálogo. Para **fazer um pedido**, o cliente **entra** ou **cria a conta** (botões no próprio formulário) e volta direto para o pedido. Em **Meus pedidos** ele acompanha a situação de cada um. A equipe entra pelo mesmo **Entrar** e vai para a área interna.

---

## Backup do banco

- **Rodando com `npm` (sem Docker):** `npm run db:backup` (na pasta `backend`). Se o `pg_dump` estiver instalado, gera um `.sql`; senão, exporta os dados num `.json`. Os arquivos ficam em `backend/backups/` e só os **14 mais recentes** são mantidos.
  - Restaurar um `.json`: `npm run db:restaurar -- backups/backup-AAAA-MM-DD-HH-MM-SS.json` (⚠️ substitui os dados atuais).
  - Restaurar um `.sql`: `psql "<DATABASE_URL>" -f arquivo.sql`.
- **Rodando no Docker:** `./scripts/backup-docker.sh` (Linux/macOS) ou `.\scripts\backup-docker.ps1` (Windows).
- **Rotina automática:** agende o comando para rodar todo dia no **Agendador de Tarefas do Windows** (ação: `npm run db:backup`, iniciar em: pasta `backend`) ou no `cron`. Guarde uma cópia dos backups fora do computador (pendrive ou nuvem).
- A pasta de backups está no `.gitignore`, porque contém dados pessoais.

---

## Publicação

### Opção A: Docker num computador do ateliê

Precisa do [Docker Desktop](https://www.docker.com/products/docker-desktop/). Na pasta do projeto:

```powershell
Copy-Item .env.docker.example .env.docker
```

Edite o `.env.docker` (senha do banco, `JWT_SECRET`, nome do ateliê) e suba tudo:

```powershell
docker compose --env-file .env.docker up -d --build
```

O site fica em `http://localhost:8080` (ou `http://IP-DO-COMPUTADOR:8080` para o celular na mesma rede Wi-Fi). As migrations são aplicadas sozinhas quando a API sobe. Para criar o primeiro administrador (não apaga nenhum dado):

```powershell
docker compose --env-file .env.docker exec -e ADMIN_NOME="Nome da costureira" -e ADMIN_EMAIL="email@exemplo.com" -e ADMIN_SENHA="senha-provisoria" api node dist/scripts/criarAdmin.js
```

Depois de entrar, cadastre as categorias, materiais e os demais usuários pelo próprio sistema.

### Opção B: plano gratuito na nuvem (Render + Vercel/Netlify)

1. **Banco:** crie um PostgreSQL gratuito no [Render](https://render.com) (ou Neon/Railway) e copie a *External Database URL*.
2. **API no Render:** *New → Web Service*, apontando para este repositório, com:
   - Root Directory: `backend`
   - Build Command: `npm ci --include=dev && npx prisma generate && npm run build`
   - Start Command: `npx prisma migrate deploy && npm start`
   - Variáveis de ambiente: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN=8h` e `CORS_ORIGIN` (endereço do site, ex.: `https://atelie.vercel.app`).
   - Para criar o primeiro administrador, rode do seu computador (pasta `backend`), com o `DATABASE_URL` do banco publicado no `backend/.env`: `$env:ADMIN_EMAIL="email@exemplo.com"; $env:ADMIN_SENHA="senha-provisoria"; npm run criar-admin` (não apaga dados). O `npm run db:seed` só serve para demonstração, pois **apaga** tudo.
3. **Site na Vercel ou Netlify:** importe o repositório com Root Directory `frontend`, comando `npm run build` e pasta de saída `dist`. Configure `VITE_API_URL=https://SUA-API.onrender.com/api`, `VITE_NOME_ATELIE` e `VITE_CONTATO_ATELIE`. Os arquivos `vercel.json` e `public/_redirects` já fazem as rotas do React funcionarem.
4. Entregue ao parceiro o endereço do site e os acessos, e peça que **troque as senhas provisórias**.

---

## Telas do site

Rotas do front-end (`frontend/src/App.tsx`). As telas da área interna são carregadas sob demanda (*lazy loading*), para a vitrine abrir mais rápido no celular.

| Caminho | Quem vê | Tela |
| --- | --- | --- |
| `/` | todos | Vitrine (catálogo e formulário de pedido) |
| `/privacidade` | todos | Aviso de privacidade (LGPD) |
| `/cadastro` | todos | Criar conta de cliente |
| `/login` | todos | Login único (equipe e clientes) |
| `/meus-pedidos` · `/conta` | cliente | Pedidos do cliente · dados da conta e troca de senha |
| `/painel`, `/materiais`, `/materiais/:id`, `/movimentacoes`, `/produtos`, `/encomendas`, `/categorias`, `/fornecedores`, `/minha-conta`, `/ajuda` | equipe | Área interna |
| `/materiais/novo`, `/materiais/:id/editar`, `/produtos/novo`, `/produtos/:id/editar`, `/relatorios`, `/usuarios` | admin | Cadastros, relatórios e usuários |

## Rotas da API

Base: `/api`. Rotas internas exigem o cabeçalho `Authorization: Bearer <token>`. Em desenvolvimento o Vite repassa `/api` para `http://localhost:3333`; no Docker, quem repassa é o nginx do front-end.

| Método e rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /publico/produtos` | público | Catálogo (só produtos visíveis) |
| `GET /saude` | público | Diz se a API e o banco estão no ar |
| `POST /auth/login` | público | Login (equipe e clientes), devolve o token |
| `POST /auth/cadastro` | público | Cliente cria a conta (perfil sempre `CLIENTE`, exige `consentimento: true`) e já recebe o token |
| `GET /cliente/encomendas` | cliente | Pedidos do cliente logado, sem telefone nem observações internas |
| `POST /cliente/encomendas` | cliente | Novo pedido (`descricao`, `produtoId` opcional); nome e telefone vêm da conta |
| `GET /auth/eu` · `PATCH /auth/senha` | logado | Dados do usuário · trocar a própria senha |
| `GET /materiais?busca=&pagina=&porPagina=&categoriaId=&abaixoDoMinimo=` · `GET /materiais/:id` | equipe | Lista paginada · detalhe |
| `POST/PUT/DELETE /materiais[/:id]` | admin | Cadastro de materiais |
| `GET/POST /movimentacoes` | equipe | Histórico · registrar (AJUSTE só admin) |
| `GET /produtos` · `GET /produtos/:id` · `POST /produtos/:id/producao` | equipe | Lista · detalhe · registrar produção (transação) |
| `POST/PUT/DELETE /produtos[/:id]` | admin | Cadastro de produtos |
| `GET /encomendas` · `GET /encomendas/:id` · `PATCH /encomendas/:id/status` | equipe | Lista · detalhe · mudar situação |
| `DELETE /encomendas/:id` | admin | Apagar pedido e dados pessoais |
| `GET/POST/PUT/DELETE /categorias`, `/fornecedores` | leitura: equipe · escrita: admin | Cadastros auxiliares |
| `GET /relatorios/resumo`, `/relatorios/encomendas-por-status` | equipe | Números do painel |
| `GET /relatorios/valor-estoque`, `/relatorios/consumo?inicio=&fim=`, `/relatorios/encomendas-por-mes?meses=` | admin | Relatórios gerenciais |
| `GET/POST/PUT/DELETE /usuarios`, `PATCH /usuarios/:id/senha` | admin | Gestão de usuários (`GET /usuarios?perfil=CLIENTE` filtra por perfil) |

"Equipe" = `ADMIN` ou `OPERADOR`; "logado" = qualquer perfil, inclusive cliente.

Erros vêm no formato `{ "erro": "mensagem", "detalhes": [...] }`, com o status HTTP certo: `400` dados inválidos, `401` sem login ou sessão expirada, `403` perfil sem permissão, `404` não encontrado, `409` conflito (ex.: e-mail já usado), `422` regra de negócio (ex.: estoque insuficiente), `429` muitas tentativas e `503` banco fora do ar.

---

## Caminho de uma requisição até o banco

Toda chamada segue as mesmas camadas:

```
Tela React → api/client.ts (fetch + token) → proxy (Vite/nginx) → Express (helmet, cors, json)
  → routes/index.ts (rate limit, autenticar, autorizar) → Controller (valida com Zod)
  → Service (regras de negócio) → Repository Prisma (+ Unit of Work se for transação)
  → PostgreSQL → resposta JSON volta pelo mesmo caminho (erros passam pelo middleware tratarErros)
```

O passo a passo completo, com os exemplos do **login** e do **registro de movimentação de estoque**, está em [`docs/caminho-da-requisicao.md`](docs/caminho-da-requisicao.md).

---

## Requisitos da proposta × onde estão no código

| Requisito (proposta POO III) | Onde |
| --- | --- |
| TypeScript com **strict** | `backend/tsconfig.json`, `frontend/tsconfig.app.json` |
| Regras de negócio em **classes de serviço** com **interfaces de repositório** | `backend/src/services/*`, `backend/src/repositories/interfaces/index.ts` |
| **Classe abstrata / polimorfismo** | `OperacaoEstoque` → `EntradaEstoque`, `SaidaEstoque`, `AjusteEstoque` (`backend/src/domain/estoque/OperacaoEstoque.ts`); `DomainError` e subclasses |
| **Genéricos** | `IRepository<T, TCriar, TAtualizar, TFiltro>`, `PaginatedResult<T>`, `useListaPaginada<T>`, `useRecurso<T>` |
| **Erros de domínio** em classes próprias | `backend/src/domain/erros.ts` |
| API REST em camadas (rotas → controladores → serviços → repositórios) | `backend/src/routes`, `controllers`, `services`, `repositories` |
| **Injeção de dependência** pelo construtor | `backend/src/container.ts` (e os testes, que injetam repositórios em memória) |
| Validação com **Zod** | `backend/src/validators/esquemas.ts`, `frontend/src/utils/esquemas.ts` |
| Prisma: **≥ 5 models** | 8 models em `backend/prisma/schema.prisma` |
| Relacionamento **1:N** e **N:N** | 1:N `Categoria→Material`, `Material→Movimentacao`...; N:N `Material↔Fornecedor` e `Produto↔Material` (ficha técnica) |
| **Migrations** versionadas e **seed** | `backend/prisma/migrations/`, `backend/prisma/seed.ts` |
| **Transação** | `PrismaUnitOfWork` + `ProdutoService.registrarProducao`, `MovimentacaoService.registrar`, `MaterialService.criar` |
| **Agregação** com relatório útil | `PrismaRelatorioRepository`: `groupBy` + `_sum`/`_count` (consumo, encomendas por status), `count`, `SUM(quantidade × custo)` (valor do estoque) e `COUNT ... GROUP BY mês` (pedidos do público por mês) |
| React: componentes funcionais tipados, `useState`, `useEffect`, **hooks próprios** | `frontend/src/hooks/*` |
| Rotas com **React Router** | `frontend/src/App.tsx` |
| Formulários com validação e mensagens de erro | `useFormulario` + esquemas Zod; erros da API aparecem por campo |
| Listagens com **busca e paginação** | `useListaPaginada` em Materiais, Movimentações, Produtos, Encomendas, Categorias, Fornecedores, Usuários |
| Layout para **celular** | `frontend/src/styles.css` (menu hambúrguer, tabelas viram cartões) |
| Login com **senha em hash** | bcrypt e JWT em `backend/src/infra/seguranca.ts`; tela `frontend/src/pages/Login.tsx`; sessão em `frontend/src/contexts/AuthContext.tsx` |
| **Dois perfis** com permissões diferentes | `ADMIN` e `OPERADOR` na equipe (`routes/index.ts` e regra do ajuste em `AjusteEstoque.permitidaPara`), mais `CLIENTE` para quem pede pela vitrine |
| Parte **pública sem login** | A vitrine `/` (catálogo) e `/privacidade` no front; `/api/publico/produtos` na API. Pedidos e acompanhamento exigem a conta de cliente (`/cadastro`, `/meus-pedidos`, `/api/cliente/*`) |
| **Testes automatizados** das regras de negócio | `backend/tests/*.test.ts` (Vitest, com repositórios falsos em memória); no front, `frontend/src/**/*.test.ts(x)` (validação, destino após o login, `RotaProtegida`, `LimiteDeErro`, componentes de UI e hooks) |
| **ESLint e Prettier** | `eslint.config.js` e `.prettierrc` nas duas pastas |
| Publicação (Docker ou nuvem gratuita) e **backup** | `docker-compose.yml`, `Dockerfile`s, `backend/scripts/backup.ts`, `scripts/backup-docker.*` |
| **LGPD**: só dados necessários, aviso de privacidade, nada sensível no Git | O cadastro de cliente pede só nome, e-mail e telefone (senha em hash), com aceite obrigatório; o cliente não vê as observações internas; `.env` e backups no `.gitignore`; seed fictício |
| Manual do usuário | Seção acima e página **Ajuda** (`frontend/src/pages/Ajuda.tsx`) |
| Diagrama de classes | [`docs/diagrama-de-classes.md`](docs/diagrama-de-classes.md) |
| Caminho de uma requisição (camadas) | [`docs/caminho-da-requisicao.md`](docs/caminho-da-requisicao.md) |

