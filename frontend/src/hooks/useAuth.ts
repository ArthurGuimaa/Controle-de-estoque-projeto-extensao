import { useContext } from 'react';
import { AuthContext, type AuthContextValor } from '../contexts/authContexto';

/** Dá acesso ao usuário logado, ao login/logout e à checagem de perfil. */
export function useAuth(): AuthContextValor {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return contexto;
}
