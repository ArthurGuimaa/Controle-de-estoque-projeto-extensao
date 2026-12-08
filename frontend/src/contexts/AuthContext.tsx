import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, api, definirAoExpirarSessao, tokenStorage } from '../api/client';
import type { Usuario } from '../api/tipos';
import { AuthContext, type AuthContextValor, type DadosCadastro } from './authContexto';

const CHAVE_USUARIO = 'estoque-costura:usuario';

/** Lembra os dados básicos do usuário para não cair no login se o servidor oscilar. */
function usuarioSalvo(): Usuario | null {
  if (!tokenStorage.obter()) return null;
  try {
    return JSON.parse(localStorage.getItem(CHAVE_USUARIO) ?? 'null') as Usuario | null;
  } catch {
    return null;
  }
}

function guardarUsuario(usuario: Usuario) {
  localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(usuarioSalvo);
  const [carregando, setCarregando] = useState(
    () => Boolean(tokenStorage.obter()) && !usuarioSalvo(),
  );

  const sair = useCallback(() => {
    tokenStorage.remover();
    localStorage.removeItem(CHAVE_USUARIO);
    setUsuario(null);
  }, []);

  // ao abrir o sistema, confirma com a API se o token salvo ainda vale
  useEffect(() => {
    definirAoExpirarSessao(sair);
    if (!tokenStorage.obter()) return;
    api
      .get<Usuario>('/auth/eu')
      .then((u) => {
        guardarUsuario(u);
        setUsuario(u);
      })
      .catch((e: unknown) => {
        // só desloga se a API disser que a sessão é inválida (e não se ela estiver fora do ar)
        if (e instanceof ApiError && e.status === 401) sair();
      })
      .finally(() => setCarregando(false));
  }, [sair]);

  /** Guarda a sessão depois de um login ou cadastro bem-sucedido. */
  const iniciarSessao = useCallback((resposta: { token: string; usuario: Usuario }) => {
    tokenStorage.salvar(resposta.token);
    guardarUsuario(resposta.usuario);
    setUsuario(resposta.usuario);
    return resposta.usuario;
  }, []);

  const atualizarDados = useCallback((novo: Usuario) => {
    guardarUsuario(novo);
    setUsuario(novo);
  }, []);

  const entrar = useCallback(
    async (email: string, senha: string) =>
      iniciarSessao(
        await api.post<{ token: string; usuario: Usuario }>('/auth/login', { email, senha }),
      ),
    [iniciarSessao],
  );

  const cadastrar = useCallback(
    async (dados: DadosCadastro) =>
      iniciarSessao(await api.post<{ token: string; usuario: Usuario }>('/auth/cadastro', dados)),
    [iniciarSessao],
  );

  const valor = useMemo<AuthContextValor>(
    () => ({
      usuario,
      carregando,
      entrar,
      cadastrar,
      atualizarDados,
      sair,
      temPerfil: (...perfis) => Boolean(usuario && perfis.includes(usuario.perfil)),
    }),
    [usuario, carregando, entrar, cadastrar, atualizarDados, sair],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
