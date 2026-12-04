import type { Request, Response } from 'express';
import { usuarioLogado } from '../middlewares/autenticacao.js';
import type { MaterialService } from '../services/MaterialService.js';
import * as esquemas from '../validators/esquemas.js';

export class MaterialController {
  constructor(private readonly service: MaterialService) {}

  listar = async (req: Request, res: Response) => {
    const { abaixoDoMinimo, ...filtro } = esquemas.validar(esquemas.filtroMaterial, req.query);
    res.json(await this.service.listar({ ...filtro, apenasAbaixoDoMinimo: abaixoDoMinimo }));
  };

  buscar = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    res.json(await this.service.buscar(id));
  };

  criar = async (req: Request, res: Response) => {
    const dados = esquemas.validar(esquemas.materialCriar, req.body);
    res.status(201).json(await this.service.criar(dados, usuarioLogado(req)));
  };

  atualizar = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    res.json(
      await this.service.atualizar(id, esquemas.validar(esquemas.materialAtualizar, req.body)),
    );
  };

  remover = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    await this.service.remover(id);
    res.status(204).end();
  };
}
