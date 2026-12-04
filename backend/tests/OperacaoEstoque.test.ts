import { describe, expect, it } from 'vitest';
import { EstoqueInsuficienteError, ValidacaoError } from '../src/domain/erros.js';
import {
  AjusteEstoque,
  EntradaEstoque,
  SaidaEstoque,
  criarOperacaoEstoque,
} from '../src/domain/estoque/OperacaoEstoque.js';

const tecido = { nome: 'Tricoline', quantidade: 10 };

describe('Operações de estoque (polimorfismo)', () => {
  it('entrada soma ao saldo', () => {
    expect(new EntradaEstoque(2.5).aplicar(tecido)).toBe(12.5);
  });

  it('saída subtrai do saldo sem erro de arredondamento', () => {
    expect(new SaidaEstoque(2.3).aplicar(tecido)).toBe(7.7);
  });

  it('saída maior que o saldo lança EstoqueInsuficienteError', () => {
    expect(() => new SaidaEstoque(10.5).aplicar(tecido)).toThrow(EstoqueInsuficienteError);
  });

  it('saída de todo o saldo deixa o estoque zerado', () => {
    expect(new SaidaEstoque(10).aplicar(tecido)).toBe(0);
  });

  it('ajuste define o saldo informado e exige motivo', () => {
    expect(new AjusteEstoque(4, 'Contagem do inventário').aplicar(tecido)).toBe(4);
    expect(new AjusteEstoque(0, 'Perdido').aplicar(tecido)).toBe(0);
    expect(() => new AjusteEstoque(4).aplicar(tecido)).toThrow(ValidacaoError);
  });

  it('não aceita quantidades zero ou negativas em entradas e saídas', () => {
    expect(() => new EntradaEstoque(0).aplicar(tecido)).toThrow(ValidacaoError);
    expect(() => new SaidaEstoque(-1).aplicar(tecido)).toThrow(ValidacaoError);
  });

  it('apenas o administrador pode fazer ajuste', () => {
    expect(new AjusteEstoque(1, 'x').permitidaPara('OPERADOR')).toBe(false);
    expect(new AjusteEstoque(1, 'x').permitidaPara('ADMIN')).toBe(true);
    expect(new SaidaEstoque(1).permitidaPara('OPERADOR')).toBe(true);
  });

  it('a fábrica cria a subclasse certa para cada tipo', () => {
    expect(criarOperacaoEstoque('ENTRADA', 1)).toBeInstanceOf(EntradaEstoque);
    expect(criarOperacaoEstoque('SAIDA', 1)).toBeInstanceOf(SaidaEstoque);
    expect(criarOperacaoEstoque('AJUSTE', 1, 'x')).toBeInstanceOf(AjusteEstoque);
  });
});
