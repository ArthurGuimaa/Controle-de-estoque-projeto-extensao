import type { Request, Response } from 'express';
import type { RelatorioService } from '../services/RelatorioService.js';
import * as esquemas from '../validators/esquemas.js';

export class RelatorioController {
  constructor(private readonly service: RelatorioService) {}

  resumo = async (_req: Request, res: Response) => {
    res.json(await this.service.resumo());
  };

  valorEstoque = async (_req: Request, res: Response) => {
    res.json(await this.service.valorEstoque());
  };

  consumo = async (req: Request, res: Response) => {
    const { inicio, fim, limite } = esquemas.validar(esquemas.filtroConsumo, req.query);
    res.json(await this.service.consumo(inicio, fim, limite));
  };

  encomendasPorStatus = async (_req: Request, res: Response) => {
    res.json(await this.service.encomendasPorStatus());
  };

  encomendasPorMes = async (req: Request, res: Response) => {
    const { meses } = esquemas.validar(esquemas.filtroMeses, req.query);
    res.json(await this.service.encomendasPorMes(meses));
  };
}
