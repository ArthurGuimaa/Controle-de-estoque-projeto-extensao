import { EstoqueInsuficienteError, ValidacaoError } from '../erros.js';
import { arredondar } from '../numeros.js';
import { Perfil, TipoMovimentacao } from '../tipos.js';

export interface SaldoMaterial {
  nome: string;
  quantidade: number;
}

/**
 * Operação sobre o estoque de um material. Cada subclasse define como o
 * saldo muda (polimorfismo) e quem pode executá-la.
 */
export abstract class OperacaoEstoque {
  abstract readonly tipo: TipoMovimentacao;

  constructor(
    readonly quantidade: number,
    readonly motivo?: string,
  ) {}

  /** Calcula o novo saldo do material, validando a operação antes. */
  aplicar(material: SaldoMaterial): number {
    this.validar();
    return arredondar(this.calcularNovoSaldo(material));
  }

  /** Por padrão qualquer perfil logado pode executar a operação. */
  permitidaPara(_perfil: Perfil): boolean {
    return true;
  }

  protected validar(): void {
    if (!Number.isFinite(this.quantidade) || this.quantidade <= 0) {
      throw new ValidacaoError('A quantidade deve ser maior que zero.');
    }
  }

  protected abstract calcularNovoSaldo(material: SaldoMaterial): number;
}

/** Compra ou recebimento de material: soma ao saldo. */
export class EntradaEstoque extends OperacaoEstoque {
  readonly tipo = TipoMovimentacao.ENTRADA;

  protected calcularNovoSaldo(material: SaldoMaterial): number {
    return material.quantidade + this.quantidade;
  }
}

/** Uso do material em uma peça: subtrai do saldo, sem deixar ficar negativo. */
export class SaidaEstoque extends OperacaoEstoque {
  readonly tipo = TipoMovimentacao.SAIDA;

  protected calcularNovoSaldo(material: SaldoMaterial): number {
    if (this.quantidade > material.quantidade) {
      throw new EstoqueInsuficienteError(material.nome, material.quantidade, this.quantidade);
    }
    return material.quantidade - this.quantidade;
  }
}

/**
 * Ajuste de inventário: a quantidade informada passa a ser o saldo
 * (ex.: depois de contar o que tem na prateleira). Só o administrador pode.
 */
export class AjusteEstoque extends OperacaoEstoque {
  readonly tipo = TipoMovimentacao.AJUSTE;

  override permitidaPara(perfil: Perfil): boolean {
    return perfil === Perfil.ADMIN;
  }

  protected override validar(): void {
    if (!Number.isFinite(this.quantidade) || this.quantidade < 0) {
      throw new ValidacaoError('O saldo ajustado não pode ser negativo.');
    }
    if (!this.motivo?.trim()) {
      throw new ValidacaoError('Informe o motivo do ajuste de estoque.');
    }
  }

  protected calcularNovoSaldo(): number {
    return this.quantidade;
  }
}

export function criarOperacaoEstoque(
  tipo: TipoMovimentacao,
  quantidade: number,
  motivo?: string,
): OperacaoEstoque {
  switch (tipo) {
    case TipoMovimentacao.ENTRADA:
      return new EntradaEstoque(quantidade, motivo);
    case TipoMovimentacao.SAIDA:
      return new SaidaEstoque(quantidade, motivo);
    case TipoMovimentacao.AJUSTE:
      return new AjusteEstoque(quantidade, motivo);
  }
}
