import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Perfil } from '../api/tipos';
import { useAuth } from '../hooks/useAuth';
import { Alerta, Carregando } from './ui';

interface Props {
  perfis?: Perfil[];
  /** Para onde mandar quem entrou mas não tem o perfil (em vez de mostrar o aviso). */
  seNegado?: string;
  children: ReactNode;
}

/** Só mostra o conteúdo para quem fez login (e, se informado, para os perfis permitidos). */
export function RotaProtegida({ perfis, seNegado, children }: Props) {
  const { usuario, carregando, temPerfil } = useAuth();
  const local = useLocation();

  if (carregando) return <Carregando />;
  if (!usuario) return <Navigate to="/login" replace state={{ de: local.pathname }} />;
  if (perfis && !temPerfil(...perfis)) {
    if (seNegado) return <Navigate to={seNegado} replace />;
    return <Alerta>Seu perfil não tem permissão para acessar esta página.</Alerta>;
  }
  return <>{children}</>;
}
