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
6. [Comandos úteis](#comandos-úteis)
7. [Manual do usuário](#manual-do-usuário)
8. [Backup do banco](#backup-do-banco)
9. [Publicação](#publicação)
10. [Rotas da API](#rotas-da-api)
11. [Requisitos da proposta × onde estão no código](#requisitos-da-proposta--onde-estão-no-código)

---

## Funcionalidades

**Área interna (com login)**

- Cadastro de **materiais** com categoria, cor, unidade (metro, carretel, unidade...), estoque mínimo, custo e fornecedores.
- **Movimentações**: entrada (compra), saída (uso) e ajuste de inventário, com histórico de saldo antes/depois e quem fez.
- Aviso de **estoque baixo** (material no mínimo ou abaixo dele).
- **Produtos** com **ficha técnica** (materiais usados em uma peça). Ao registrar a produção de N peças, o sistema dá baixa em todos os materiais **numa única transação**: se faltar um, nada é baixado.
- **Encomendas** recebidas pela página pública, com fluxo de situação: Recebida → Em produção → Pronta → Entregue (ou Cancelada).
- **Relatórios**: dinheiro parado no estoque por categoria e materiais mais usados no período (com custo estimado).
- **Usuários** com dois perfis: **Administrador(a)** e **Operador(a)**.
- Listagens com **busca e paginação**; layout que funciona no **celular**.

**Página pública (sem login)**

- Catálogo de peças e serviços do ateliê.
- Formulário de **encomenda** com **aviso de privacidade (LGPD)** e aceite obrigatório.

## Tecnologias

| Parte | Tecnologias |
| --- | --- |
| Back-end | Node.js, TypeScript (strict), Express 5, Prisma 6, PostgreSQL, Zod, bcryptjs, JWT |
| Front-end | React 19, TypeScript (strict), React Router 7, Vite, Zod |
| Qualidade | Vitest, ESLint, Prettier |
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
│       ├── api/              # cliente HTTP e tipos
│       ├── components/       # componentes reutilizáveis
│       ├── contexts/         # contexto de autenticação
│       ├── hooks/            # hooks próprios (useListaPaginada, useFormulario, useRecurso, useDebounce, useAuth)
│       ├── pages/            # telas (e pages/publico para a parte pública)
│       └── utils/            # validação dos formulários e formatação
├── docs/diagrama-de-classes.md
├── docker-compose.yml
└── scripts/                  # backup quando roda no Docker
```

---

## Como rodar no computador (passo a passo)

### Pré-requisitos

- **Node.js 20 ou mais novo** ([nodejs.org](https://nodejs.org)). Confira com `node -v`.
- Não é preciso instalar o PostgreSQL: o projeto tem um comando que sobe um **PostgreSQL local embutido** (`npm run db:local`). Se preferir, dá para usar um PostgreSQL próprio ou o Docker (veja [Publicação](#publicação)).

Você vai usar **3 terminais** (banco, API e site). Os comandos abaixo são para o PowerShell, a partir da pasta do projeto.

### 1) Banco de dados e API (back-end)

Terminal 1, instale as dependências e crie o `.env`:

```powershell
cd backend
```

```powershell
npm install
```

```powershell
Copy-Item .env.example .env
```

Abra o `backend/.env` e troque pelo menos o `JWT_SECRET` (qualquer texto longo e aleatório). Depois suba o banco local **e deixe este terminal aberto**:

```powershell
npm run db:local
```

Terminal 2 (também na pasta `backend`), crie as tabelas, coloque os dados de exemplo e suba a API:

```powershell
npx prisma migrate deploy
```

```powershell
npm run db:seed
```

```powershell
npm run dev
```

A API fica em `http://localhost:3333/api` (teste em `http://localhost:3333/api/saude`).

> Usando um PostgreSQL próprio? Pule o `npm run db:local` e coloque o endereço dele no `DATABASE_URL` do `.env`.

### 2) Site (front-end)

Terminal 3:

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

⚠️ São **senhas provisórias**: troque em **Minha conta** no primeiro acesso. Todos os dados do seed são **fictícios**.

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

---

## Manual do usuário

### Perfis de acesso

| O que dá para fazer | Administrador(a) | Operador(a) |
| --- | :---: | :---: |
| Ver painel, materiais, produtos, categorias e fornecedores | ✅ | ✅ |
| Registrar **entrada** e **saída** de material | ✅ | ✅ |
| Registrar **produção** de peças | ✅ | ✅ |
| Atualizar a situação das **encomendas** | ✅ | ✅ |
| Fazer **ajuste** de estoque (inventário) | ✅ | ❌ |
| Cadastrar, editar e excluir materiais, produtos, categorias e fornecedores | ✅ | ❌ |
| Ver **relatórios** de valor e consumo | ✅ | ❌ |
| Excluir encomendas (ex.: cliente pediu para apagar os dados) | ✅ | ❌ |
| Gerenciar **usuários** | ✅ | ❌ |

### Tarefas do dia a dia

1. **Comprei material** → *Materiais* → clique no material → *Registrar movimentação* → **Entrada** → informe a quantidade (pode usar vírgula, ex.: `2,5`) e o motivo.
2. **Usei material numa peça avulsa** → mesmo caminho, escolhendo **Saída**. O sistema não deixa tirar mais do que existe.
3. **Terminei peças de um modelo** → *Produtos* → **Registrar produção** → informe quantas peças. A baixa de todos os materiais da ficha técnica é feita de uma vez.
4. **Contei a prateleira e o número não bate** (só administrador) → no material, escolha **Ajuste**, informe o saldo contado e o motivo.
5. **O que preciso comprar?** → o *Painel* mostra os materiais em estoque baixo. Em *Materiais*, marque **Só estoque baixo**.
6. **Chegou um pedido pelo site** → *Encomendas* → **Atualizar** para mudar a situação e anotar uma observação interna.
7. **Novo modelo** (administrador) → *Produtos* → **+ Novo produto** → preencha os dados e monte a **ficha técnica** (materiais usados em UMA peça). Desmarque "Mostrar na página pública" se não quiser exibir no site.
8. **Nova funcionária** (administrador) → *Usuários* → **+ Novo usuário** com uma senha provisória. Ela troca a senha em *Minha conta*.

### Página pública

O endereço principal do site (ex.: `http://localhost:5173/`) é a página que o ateliê pode divulgar: mostra o catálogo e o formulário de pedidos. O botão **Área interna** leva para o login.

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

## Rotas da API

Base: `/api`. Rotas internas exigem o cabeçalho `Authorization: Bearer <token>`.

| Método e rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /publico/produtos` | público | Catálogo (só produtos visíveis) |
| `POST /publico/encomendas` | público | Novo pedido (exige `consentimento: true`) |
| `POST /auth/login` | público | Login, devolve o token |
| `GET /auth/eu` · `PATCH /auth/senha` | logado | Dados do usuário · trocar a própria senha |
| `GET /materiais?busca=&pagina=&porPagina=&categoriaId=&abaixoDoMinimo=` | logado | Lista paginada |
| `POST/PUT/DELETE /materiais[/:id]` | admin | Cadastro de materiais |
| `GET/POST /movimentacoes` | logado | Histórico · registrar (AJUSTE só admin) |
| `GET /produtos` · `POST /produtos/:id/producao` | logado | Lista · registrar produção (transação) |
| `POST/PUT/DELETE /produtos[/:id]` | admin | Cadastro de produtos |
| `GET /encomendas` · `PATCH /encomendas/:id/status` | logado | Lista · mudar situação |
| `DELETE /encomendas/:id` | admin | Apagar pedido e dados pessoais |
| `GET/POST/PUT/DELETE /categorias`, `/fornecedores` | leitura: logado · escrita: admin | Cadastros auxiliares |
| `GET /relatorios/resumo`, `/relatorios/encomendas-por-status` | logado | Números do painel |
| `GET /relatorios/valor-estoque`, `/relatorios/consumo?inicio=&fim=` | admin | Relatórios gerenciais |
| `GET/POST/PUT/DELETE /usuarios`, `PATCH /usuarios/:id/senha` | admin | Gestão de usuários |

Erros vêm no formato `{ "erro": "mensagem", "detalhes": [...] }`.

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
| **Agregação** com relatório útil | `PrismaRelatorioRepository`: `groupBy` + `_sum`/`_count` (consumo, encomendas por status), `count`, e `SUM(quantidade × custo)` (valor do estoque) |
| React: componentes funcionais tipados, `useState`, `useEffect`, **hooks próprios** | `frontend/src/hooks/*` |
| Rotas com **React Router** | `frontend/src/App.tsx` |
| Formulários com validação e mensagens de erro | `useFormulario` + esquemas Zod; erros da API aparecem por campo |
| Listagens com **busca e paginação** | `useListaPaginada` em Materiais, Movimentações, Produtos, Encomendas, Categorias, Fornecedores, Usuários |
| Layout para **celular** | `frontend/src/styles.css` (menu hambúrguer, tabelas viram cartões) |
| Login com **senha em hash** | bcrypt em `backend/src/infra/seguranca.ts` |
| **Dois perfis** com permissões diferentes | `ADMIN` e `OPERADOR` (`routes/index.ts` e regra do ajuste em `AjusteEstoque.permitidaPara`) |
| Parte **pública sem login** | `/` e `/privacidade` no front; `/api/publico/*` na API |
| **Testes automatizados** das regras de negócio | `backend/tests/*.test.ts` (Vitest) e `frontend/src/utils/esquemas.test.ts` |
| **ESLint e Prettier** | `eslint.config.js` e `.prettierrc` nas duas pastas |
| Publicação (Docker ou nuvem gratuita) e **backup** | `docker-compose.yml`, `Dockerfile`s, `backend/scripts/backup.ts`, `scripts/backup-docker.*` |
| **LGPD**: só dados necessários, aviso de privacidade, nada sensível no Git | Formulário público pede só nome e telefone, com aceite obrigatório; `.env` e backups no `.gitignore`; seed fictício |
| Diagrama de classes | [`docs/diagrama-de-classes.md`](docs/diagrama-de-classes.md) |

> Itens da proposta que dependem da equipe e do parceiro (termo de parceria, registros de encontros, oficina de capacitação, relatório de extensão, publicação de fato e pull requests revisados) não fazem parte do código e devem ser feitos pela equipe.
