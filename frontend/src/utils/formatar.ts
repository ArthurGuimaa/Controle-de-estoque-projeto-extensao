import type { Perfil, StatusEncomenda, TipoMovimentacao, UnidadeMedida } from '../api/tipos';

export const UNIDADES: Record<UnidadeMedida, { nome: string; sigla: string }> = {
  METRO: { nome: 'Metro', sigla: 'm' },
  CENTIMETRO: { nome: 'Centímetro', sigla: 'cm' },
  UNIDADE: { nome: 'Unidade', sigla: 'un' },
  CARRETEL: { nome: 'Carretel', sigla: 'carretel' },
  ROLO: { nome: 'Rolo', sigla: 'rolo' },
  PACOTE: { nome: 'Pacote', sigla: 'pct' },
  GRAMA: { nome: 'Grama', sigla: 'g' },
};

export const TIPOS_MOVIMENTACAO: Record<TipoMovimentacao, string> = {
  ENTRADA: 'Entrada',
  SAIDA: 'Saída',
  AJUSTE: 'Ajuste',
};

export const STATUS_ENCOMENDA: Record<StatusEncomenda, string> = {
  RECEBIDA: 'Recebida',
  EM_PRODUCAO: 'Em produção',
  PRONTA: 'Pronta',
  ENTREGUE: 'Entregue',
  CANCELADA: 'Cancelada',
};

/** Mesmas regras do back-end: para onde cada status pode ir. */
export const PROXIMOS_STATUS: Record<StatusEncomenda, StatusEncomenda[]> = {
  RECEBIDA: ['EM_PRODUCAO', 'CANCELADA'],
  EM_PRODUCAO: ['PRONTA', 'CANCELADA'],
  PRONTA: ['ENTREGUE', 'EM_PRODUCAO', 'CANCELADA'],
  ENTREGUE: [],
  CANCELADA: [],
};

export const PERFIS: Record<Perfil, string> = {
  ADMIN: 'Chefe', // dona do ateliê: acesso total (no código o perfil continua ADMIN)
  OPERADOR: 'Operador(a)',
  CLIENTE: 'Cliente',
};

/** Perfis da equipe do ateliê: só eles entram na área interna. */
export const PERFIS_EQUIPE: Perfil[] = ['ADMIN', 'OPERADOR'];

const moedaFormatador = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const numeroFormatador = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

export const formatarMoeda = (valor: number) => moedaFormatador.format(valor);

export const formatarNumero = (valor: number) => numeroFormatador.format(valor);

export function formatarQuantidade(valor: number, unidade: UnidadeMedida): string {
  return `${formatarNumero(valor)} ${UNIDADES[unidade].sigla}`;
}

export function formatarData(iso: string, comHora = true): string {
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    ...(comHora && { timeStyle: 'short' }),
  });
}

/** Converte o texto digitado ("2,5", "2.5" ou "1.234,5") em número. Texto vazio vira NaN. */
export function lerNumero(texto: string): number {
  const t = texto.trim();
  if (t === '') return Number.NaN;
  return Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
}
