/**
 * Tipos de domínio. São independentes do Prisma, mas usam os mesmos valores
 * dos enums do schema, então os dois são compatíveis.
 */
export const Perfil = { ADMIN: 'ADMIN', OPERADOR: 'OPERADOR', CLIENTE: 'CLIENTE' } as const;
export type Perfil = (typeof Perfil)[keyof typeof Perfil];

/** Perfis da equipe do ateliê: só eles entram na área interna. */
export const PERFIS_EQUIPE: readonly Perfil[] = [Perfil.ADMIN, Perfil.OPERADOR];

export const UnidadeMedida = {
  METRO: 'METRO',
  CENTIMETRO: 'CENTIMETRO',
  UNIDADE: 'UNIDADE',
  CARRETEL: 'CARRETEL',
  ROLO: 'ROLO',
  PACOTE: 'PACOTE',
  GRAMA: 'GRAMA',
} as const;
export type UnidadeMedida = (typeof UnidadeMedida)[keyof typeof UnidadeMedida];

export const TipoMovimentacao = { ENTRADA: 'ENTRADA', SAIDA: 'SAIDA', AJUSTE: 'AJUSTE' } as const;
export type TipoMovimentacao = (typeof TipoMovimentacao)[keyof typeof TipoMovimentacao];

export const StatusEncomenda = {
  RECEBIDA: 'RECEBIDA',
  EM_PRODUCAO: 'EM_PRODUCAO',
  PRONTA: 'PRONTA',
  ENTREGUE: 'ENTREGUE',
  CANCELADA: 'CANCELADA',
} as const;
export type StatusEncomenda = (typeof StatusEncomenda)[keyof typeof StatusEncomenda];

/** Usuário que fez login (vai dentro do token). */
export interface UsuarioAutenticado {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
}
