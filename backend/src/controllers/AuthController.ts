import type { Request, Response } from 'express';
import { usuarioLogado } from '../middlewares/autenticacao.js';
import type { AuthService } from '../services/AuthService.js';
import type { UsuarioService } from '../services/UsuarioService.js';
import * as esquemas from '../validators/esquemas.js';

export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usuarioService: UsuarioService,
  ) {}

  login = async (req: Request, res: Response) => {
    const { email, senha } = esquemas.validar(esquemas.login, req.body);
    res.json(await this.authService.login(email, senha));
  };

  cadastro = async (req: Request, res: Response) => {
    const { consentimento: _aceite, ...dados } = esquemas.validar(
      esquemas.cadastroCliente,
      req.body,
    );
    res.status(201).json(await this.authService.cadastrarCliente(dados));
  };

  eu = async (req: Request, res: Response) => {
    res.json(await this.usuarioService.buscar(usuarioLogado(req).id));
  };

  alterarSenha = async (req: Request, res: Response) => {
    const { senhaAtual, novaSenha } = esquemas.validar(esquemas.alterarSenha, req.body);
    await this.authService.alterarSenha(usuarioLogado(req).id, senhaAtual, novaSenha);
    res.status(204).end();
  };
}
