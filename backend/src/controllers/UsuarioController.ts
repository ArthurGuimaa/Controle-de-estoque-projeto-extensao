import type { Request, Response } from 'express';
import { usuarioLogado } from '../middlewares/autenticacao.js';
import type { UsuarioService } from '../services/UsuarioService.js';
import * as esquemas from '../validators/esquemas.js';

export class UsuarioController {
  constructor(private readonly service: UsuarioService) {}

  listar = async (req: Request, res: Response) => {
    res.json(await this.service.listar(esquemas.validar(esquemas.filtroUsuario, req.query)));
  };

  buscar = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    res.json(await this.service.buscar(id));
  };

  criar = async (req: Request, res: Response) => {
    res
      .status(201)
      .json(await this.service.criar(esquemas.validar(esquemas.usuarioCriar, req.body)));
  };

  atualizar = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    const dados = esquemas.validar(esquemas.usuarioAtualizar, req.body);
    res.json(await this.service.atualizar(id, dados, usuarioLogado(req)));
  };

  redefinirSenha = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    const { novaSenha } = esquemas.validar(esquemas.redefinirSenha, req.body);
    await this.service.redefinirSenha(id, novaSenha);
    res.status(204).end();
  };

  /** A Chefe exclui a conta (apaga de vez ou arquiva, se houver histórico de estoque). */
  excluir = async (req: Request, res: Response) => {
    const { id } = esquemas.validar(esquemas.paramId, req.params);
    res.json(await this.service.excluir(id, usuarioLogado(req)));
  };
}
