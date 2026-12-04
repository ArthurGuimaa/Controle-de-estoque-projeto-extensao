import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { DomainError } from '../domain/erros.js';

export function rotaNaoEncontrada(req: Request, res: Response) {
  res.status(404).json({ erro: `Rota ${req.method} ${req.path} não encontrada.` });
}

/** Códigos do Prisma que indicam banco fora do ar ou sem as tabelas criadas. */
const ERROS_DE_CONEXAO = new Set(['P1000', 'P1001', 'P1002', 'P1003', 'P1017']);
const ERROS_DE_TABELA = new Set(['P2021', 'P2022']);

const MENSAGEM_BANCO_FORA =
  'O banco de dados não está respondendo. Inicie o sistema com "npm run dev" na pasta do projeto ' +
  '(ou "npm run db:local" na pasta backend) e tente de novo.';
const MENSAGEM_SEM_TABELAS =
  'O banco de dados ainda não tem as tabelas. Rode "npx prisma migrate deploy" na pasta backend.';

export function tratarErros(erro: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (erro instanceof DomainError) {
    res.status(erro.statusCode).json({ erro: erro.message, detalhes: erro.detalhes });
    return;
  }
  if (
    erro instanceof Prisma.PrismaClientInitializationError ||
    (erro instanceof Prisma.PrismaClientKnownRequestError && ERROS_DE_CONEXAO.has(erro.code))
  ) {
    console.error('[banco] Sem conexão com o banco de dados:', (erro as Error).message.trim());
    res.status(503).json({ erro: MENSAGEM_BANCO_FORA });
    return;
  }
  if (erro instanceof Prisma.PrismaClientKnownRequestError && ERROS_DE_TABELA.has(erro.code)) {
    console.error('[banco] Tabela ou coluna inexistente:', erro.message.trim());
    res.status(503).json({ erro: MENSAGEM_SEM_TABELAS });
    return;
  }
  if (erro instanceof Prisma.PrismaClientKnownRequestError) {
    if (erro.code === 'P2002') {
      res.status(409).json({ erro: 'Já existe um registro com esses dados.' });
      return;
    }
    if (erro.code === 'P2025') {
      res.status(404).json({ erro: 'Registro não encontrado.' });
      return;
    }
    if (erro.code === 'P2003') {
      res
        .status(409)
        .json({ erro: 'O registro está ligado a outros dados e não pode ser alterado.' });
      return;
    }
  }
  if (erro instanceof SyntaxError && 'body' in erro) {
    res.status(400).json({ erro: 'JSON inválido no corpo da requisição.' });
    return;
  }
  console.error(erro);
  res.status(500).json({ erro: 'Erro interno no servidor. Tente novamente.' });
}
