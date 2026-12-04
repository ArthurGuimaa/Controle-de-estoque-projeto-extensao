import type { UsuarioAutenticado } from '../domain/tipos.js';

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioAutenticado;
    }
  }
}

export {};
