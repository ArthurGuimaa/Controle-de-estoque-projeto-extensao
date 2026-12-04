import { createContext } from 'react';
import type { Perfil, Usuario } from '../api/tipos';

export interface AuthContextValor {
  usuario: Usuario | null;
  carregando: boolean;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => void;
  temPerfil: (...perfis: Perfil[]) => boolean;
}

export const AuthContext = createContext<AuthContextValor | null>(null);
