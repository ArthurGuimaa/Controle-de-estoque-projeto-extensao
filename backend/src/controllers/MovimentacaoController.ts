import type { Request, Response } from 'express';
import { usuarioLogado } from '../middlewares/autenticacao.js';
import type { MovimentacaoService } from '../services/MovimentacaoService.js';
import * as esquemas from '../validators/esquemas.js';

export class MovimentacaoController {
  constructor(private readonly service: MovimentacaoService) {}

  listar = async (req: Request, res: Response) => {
    res.json(await this.service.listar(esquemas.validar(esquemas.filtroMovimentacao, req.query)));
  };

  registrar = async (req: Request, res: Response) => {
    const dados = esquemas.validar(esquemas.movimentacao, req.body);
    res.status(201).json(await this.service.registrar(dados, usuarioLogado(req)));
  };
}
