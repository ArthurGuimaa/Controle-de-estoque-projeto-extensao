import type { Request, Response } from 'express';
import type { EncomendaService } from '../services/EncomendaService.js';
import * as esquemas from '../validators/esquemas.js';

export class EncomendaController {
  constructor(private readonly service: EncomendaService) {}

  listar = async (req: Request, res: Response) => {
    res.json(await this.service.listar(esquemas.validar(esquemas.filtroEncomenda, req.query)));
  };

  buscar = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    res.json(await this.service.buscar(id));
  };

  criarPublica = async (req: Request, res: Response) => {
    const dados = esquemas.validar(esquemas.encomendaPublica, req.body);
    res.status(201).json(await this.service.criarPublica(dados));
  };

  consultarPublica = async (req: Request, res: Response) => {
    const { id, telefone } = esquemas.validar(esquemas.consultaEncomenda, req.body);
    res.json(await this.service.consultarPublica(id, telefone));
  };

  atualizarStatus = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    const { status, observacaoInterna } = esquemas.validar(esquemas.encomendaStatus, req.body);
    res.json(await this.service.atualizarStatus(id, status, observacaoInterna));
  };

  remover = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    await this.service.remover(id);
    res.status(204).end();
  };
}
