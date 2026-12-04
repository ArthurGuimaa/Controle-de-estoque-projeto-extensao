import type { Request, Response } from 'express';
import { usuarioLogado } from '../middlewares/autenticacao.js';
import type { ProdutoService } from '../services/ProdutoService.js';
import * as esquemas from '../validators/esquemas.js';

export class ProdutoController {
  constructor(private readonly service: ProdutoService) {}

  listar = async (req: Request, res: Response) => {
    res.json(await this.service.listar(esquemas.validar(esquemas.paginacao, req.query)));
  };

  listarPublicos = async (req: Request, res: Response) => {
    res.json(await this.service.listarPublicos(esquemas.validar(esquemas.paginacao, req.query)));
  };

  buscar = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    res.json(await this.service.buscar(id));
  };

  criar = async (req: Request, res: Response) => {
    res
      .status(201)
      .json(await this.service.criar(esquemas.validar(esquemas.produtoCriar, req.body)));
  };

  atualizar = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    res.json(
      await this.service.atualizar(id, esquemas.validar(esquemas.produtoAtualizar, req.body)),
    );
  };

  remover = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    await this.service.remover(id);
    res.status(204).end();
  };

  registrarProducao = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    const { quantidadePecas } = esquemas.validar(esquemas.producao, req.body);
    res
      .status(201)
      .json(await this.service.registrarProducao(id, quantidadePecas, usuarioLogado(req)));
  };
}
