import type { Request, Response } from 'express';
import type { FornecedorService } from '../services/FornecedorService.js';
import * as esquemas from '../validators/esquemas.js';

export class FornecedorController {
  constructor(private readonly service: FornecedorService) {}

  listar = async (req: Request, res: Response) => {
    res.json(await this.service.listar(esquemas.validar(esquemas.paginacao, req.query)));
  };

  buscar = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    res.json(await this.service.buscar(id));
  };

  criar = async (req: Request, res: Response) => {
    res.status(201).json(await this.service.criar(esquemas.validar(esquemas.fornecedor, req.body)));
  };

  atualizar = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    res.json(
      await this.service.atualizar(id, esquemas.validar(esquemas.fornecedor.partial(), req.body)),
    );
  };

  remover = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    await this.service.remover(id);
    res.status(204).end();
  };
}
