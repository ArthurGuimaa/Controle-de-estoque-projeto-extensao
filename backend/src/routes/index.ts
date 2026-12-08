import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { Container } from '../container.js';
import { Perfil } from '../domain/tipos.js';
import { autenticar, autorizar } from '../middlewares/autenticacao.js';

const { ADMIN, OPERADOR, CLIENTE } = Perfil;

/** Limita tentativas para evitar abuso (força bruta no login, contas falsas e spam de pedidos). */
const limitar = (maximo: number, mensagem: string) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: maximo,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { erro: mensagem },
  });

export function criarRotas({ authService, verificarBanco, controllers: c }: Container): Router {
  const api = Router();
  const logado = autenticar(authService);
  // "todos" = toda a equipe do ateliê. Clientes nunca passam por estas rotas.
  const todos = autorizar(ADMIN, OPERADOR);
  const admin = autorizar(ADMIN);
  const cliente = autorizar(CLIENTE);

  // diz se a API e o banco estão no ar (útil para conferir a publicação)
  api.get('/saude', async (_req, res) => {
    const bancoOk = await verificarBanco();
    res
      .status(bancoOk ? 200 : 503)
      .json({ status: bancoOk ? 'ok' : 'erro', banco: bancoOk ? 'ok' : 'indisponível' });
  });

  // ---------- parte pública (sem login): só a vitrine ----------
  api.get('/publico/produtos', c.produtos.listarPublicos);

  // ---------- autenticação ----------
  api.post(
    '/auth/login',
    limitar(20, 'Muitas tentativas de login. Aguarde 15 minutos.'),
    c.auth.login,
  );
  api.post(
    '/auth/cadastro',
    limitar(10, 'Muitas contas criadas a partir desta conexão. Tente mais tarde.'),
    c.auth.cadastro,
  );
  api.get('/auth/eu', logado, c.auth.eu);
  api.patch('/auth/senha', logado, c.auth.alterarSenha);

  // ---------- área do cliente (pedidos exigem login de cliente) ----------
  api.get('/cliente/encomendas', logado, cliente, c.encomendas.listarDoCliente);
  api.post(
    '/cliente/encomendas',
    logado,
    cliente,
    limitar(10, 'Muitos pedidos enviados. Tente novamente mais tarde.'),
    c.encomendas.criarDoCliente,
  );

  // ---------- usuários (somente a Chefe: perfil ADMIN) ----------
  api.get('/usuarios', logado, admin, c.usuarios.listar);
  api.get('/usuarios/:id', logado, admin, c.usuarios.buscar);
  api.post('/usuarios', logado, admin, c.usuarios.criar);
  api.put('/usuarios/:id', logado, admin, c.usuarios.atualizar);
  api.patch('/usuarios/:id/senha', logado, admin, c.usuarios.redefinirSenha);
  api.delete('/usuarios/:id', logado, admin, c.usuarios.excluir);

  // ---------- categorias ----------
  api.get('/categorias', logado, todos, c.categorias.listar);
  api.get('/categorias/:id', logado, todos, c.categorias.buscar);
  api.post('/categorias', logado, admin, c.categorias.criar);
  api.put('/categorias/:id', logado, admin, c.categorias.atualizar);
  api.delete('/categorias/:id', logado, admin, c.categorias.remover);

  // ---------- fornecedores ----------
  api.get('/fornecedores', logado, todos, c.fornecedores.listar);
  api.get('/fornecedores/:id', logado, todos, c.fornecedores.buscar);
  api.post('/fornecedores', logado, admin, c.fornecedores.criar);
  api.put('/fornecedores/:id', logado, admin, c.fornecedores.atualizar);
  api.delete('/fornecedores/:id', logado, admin, c.fornecedores.remover);

  // ---------- materiais ----------
  api.get('/materiais', logado, todos, c.materiais.listar);
  api.get('/materiais/:id', logado, todos, c.materiais.buscar);
  api.post('/materiais', logado, admin, c.materiais.criar);
  api.put('/materiais/:id', logado, admin, c.materiais.atualizar);
  api.delete('/materiais/:id', logado, admin, c.materiais.remover);

  // ---------- movimentações (ajuste: só admin, regra no serviço) ----------
  api.get('/movimentacoes', logado, todos, c.movimentacoes.listar);
  api.post('/movimentacoes', logado, todos, c.movimentacoes.registrar);

  // ---------- produtos ----------
  api.get('/produtos', logado, todos, c.produtos.listar);
  api.get('/produtos/:id', logado, todos, c.produtos.buscar);
  api.post('/produtos', logado, admin, c.produtos.criar);
  api.put('/produtos/:id', logado, admin, c.produtos.atualizar);
  api.delete('/produtos/:id', logado, admin, c.produtos.remover);
  api.post('/produtos/:id/producao', logado, todos, c.produtos.registrarProducao);

  // ---------- encomendas ----------
  api.get('/encomendas', logado, todos, c.encomendas.listar);
  api.get('/encomendas/:id', logado, todos, c.encomendas.buscar);
  api.patch('/encomendas/:id/status', logado, todos, c.encomendas.atualizarStatus);
  api.delete('/encomendas/:id', logado, admin, c.encomendas.remover);

  // ---------- relatórios ----------
  api.get('/relatorios/resumo', logado, todos, c.relatorios.resumo);
  api.get('/relatorios/encomendas-por-status', logado, todos, c.relatorios.encomendasPorStatus);
  api.get('/relatorios/valor-estoque', logado, admin, c.relatorios.valorEstoque);
  api.get('/relatorios/consumo', logado, admin, c.relatorios.consumo);
  api.get('/relatorios/encomendas-por-mes', logado, admin, c.relatorios.encomendasPorMes);

  return api;
}
