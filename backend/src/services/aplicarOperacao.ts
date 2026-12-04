import type { Movimentacao } from '../domain/entidades.js';
import { NaoEncontradoError, RegraDeNegocioError } from '../domain/erros.js';
import type { OperacaoEstoque } from '../domain/estoque/OperacaoEstoque.js';
import type { RepositoriosTransacionais } from '../repositories/interfaces/index.js';

/**
 * Aplica uma operação de estoque a um material e grava a movimentação.
 * Deve ser chamada DENTRO de uma transação (IUnitOfWork).
 */
export async function aplicarOperacao(
  repos: RepositoriosTransacionais,
  materialId: number,
  operacao: OperacaoEstoque,
  usuarioId: number,
  produtoId?: number,
): Promise<Movimentacao> {
  const material = await repos.materiais.buscarParaAtualizar(materialId);
  if (!material) throw new NaoEncontradoError('Material', materialId);
  if (!material.ativo) {
    throw new RegraDeNegocioError(`O material "${material.nome}" está desativado.`);
  }

  const novoSaldo = operacao.aplicar(material);
  await repos.materiais.atualizarQuantidade(materialId, novoSaldo);

  return repos.movimentacoes.criar({
    tipo: operacao.tipo,
    quantidade: operacao.quantidade,
    saldoAnterior: material.quantidade,
    saldoPosterior: novoSaldo,
    motivo: operacao.motivo?.trim() || null,
    materialId,
    usuarioId,
    produtoId: produtoId ?? null,
  });
}
