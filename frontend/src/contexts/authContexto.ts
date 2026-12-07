import { createContext } from 'react';
import type { Perfil, Usuario } from '../api/tipos';

export interface DadosCadastro {
  nome: string;
  email: string;
  telefone: string;
  senha: string;
  consentimento: true;
}

export interface AuthContextValor {
  usuario: Usuario | null;
  carregando: boolean;
  /** Faz login e devolve o usuário (para saber para onde levá-lo). */
  entrar: (email: string, senha: string) => Promise<Usuario>;
  /** Cliente cria a própria conta na vitrine e já sai logado. */
  cadastrar: (dados: DadosCadastro) => Promise<Usuario>;
  sair: () => void;
  temPerfil: (...perfis: Perfil[]) => boolean;
}

export const AuthContext = createContext<AuthContextValor | null>(null);
