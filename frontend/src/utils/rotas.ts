import type { Usuario } from '../api/tipos';

/** Página inicial de cada perfil depois do login: o cliente vai para a vitrine; a equipe, para o painel. */
export function inicioDoPerfil(usuario: Usuario): string {
  return usuario.perfil === 'CLIENTE' ? '/' : '/painel';
}

const ehAreaDoCliente = (caminho: string) =>
  caminho === '/' || caminho.startsWith('/#') || caminho.startsWith('/meus-pedidos');

/**
 * Para onde levar a pessoa depois de entrar ou criar a conta: volta para a página que ela
 * tentou abrir, desde que o perfil dela possa ver essa página; senão, vai para o início do perfil.
 */
export function destinoAposEntrar(usuario: Usuario, pedido?: string | null): string {
  if (!pedido) return inicioDoPerfil(usuario);
  const permitido =
    usuario.perfil === 'CLIENTE' ? ehAreaDoCliente(pedido) : !pedido.startsWith('/meus-pedidos');
  return permitido ? pedido : inicioDoPerfil(usuario);
}
