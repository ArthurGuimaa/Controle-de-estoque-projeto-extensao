import type { NextFunction, Request, Response } from 'express';
import { AcessoNegadoError, NaoAutenticadoError } from '../domain/erros.js';
import type { Perfil, UsuarioAutenticado } from '../domain/tipos.js';
import type { AuthService } from '../services/AuthService.js';

/** Exige um token válido no cabeçalho Authorization: Bearer <token>. */
export function autenticar(authService: AuthService) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const [tipo, token] = (req.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) throw new NaoAutenticadoError();
    req.usuario = await authService.autenticar(token);
    next();
  };
}

/** Libera a rota apenas para os perfis informados. */
export function autorizar(...perfis: Perfil[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.usuario) throw new NaoAutenticadoError();
    if (!perfis.includes(req.usuario.perfil)) throw new AcessoNegadoError();
    next();
  };
}

export function usuarioLogado(req: Request): UsuarioAutenticado {
  if (!req.usuario) throw new NaoAutenticadoError();
  return req.usuario;
}
