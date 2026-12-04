import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { DomainError } from '../domain/erros.js';

export function rotaNaoEncontrada(req: Request, res: Response) {
  res.status(404).json({ erro: `Rota ${req.method} ${req.path} não encontrada.` });
}

export function tratarErros(erro: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (erro instanceof DomainError) {
    res.status(erro.statusCode).json({ erro: erro.message, detalhes: erro.detalhes });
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
