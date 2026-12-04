import { describe, expect, it } from 'vitest';
import { esquemaEncomenda, esquemaMaterial, esquemaMovimentacao } from './esquemas';
import { lerNumero } from './formatar';

describe('lerNumero', () => {
  it('aceita vírgula ou ponto como separador decimal', () => {
    expect(lerNumero('2,5')).toBe(2.5);
    expect(lerNumero('2.5')).toBe(2.5);
    expect(lerNumero('1.234,5')).toBe(1234.5);
    expect(lerNumero('')).toBeNaN();
  });
});

describe('validação dos formulários', () => {
  it('material: converte números digitados e acusa campos inválidos', () => {
    const ok = esquemaMaterial.safeParse({
      nome: 'Linha',
      cor: '',
      descricao: '',
      unidade: 'CARRETEL',
      categoriaId: '2',
      estoqueMinimo: '3',
      custoUnitario: '6,50',
      quantidadeInicial: '',
      fornecedorIds: [],
    });
    expect(ok.success && ok.data).toMatchObject({
      categoriaId: 2,
      custoUnitario: 6.5,
      quantidadeInicial: 0,
      cor: null,
    });

    const erro = esquemaMaterial.safeParse({
      ...ok.data,
      nome: 'L',
      estoqueMinimo: '-1',
      categoriaId: '',
      custoUnitario: 'abc',
      quantidadeInicial: '',
    });
    expect(erro.success).toBe(false);
    const campos = erro.error?.issues.map((i) => i.path[0]);
    expect(campos).toEqual(
      expect.arrayContaining(['nome', 'estoqueMinimo', 'categoriaId', 'custoUnitario']),
    );
  });

  it('movimentação: ajuste exige motivo e saída exige quantidade positiva', () => {
    expect(
      esquemaMovimentacao.safeParse({ tipo: 'AJUSTE', quantidade: '0', motivo: '' }).success,
    ).toBe(false);
    expect(
      esquemaMovimentacao.safeParse({ tipo: 'AJUSTE', quantidade: '0', motivo: 'Contagem' })
        .success,
    ).toBe(true);
    expect(
      esquemaMovimentacao.safeParse({ tipo: 'SAIDA', quantidade: '0', motivo: '' }).success,
    ).toBe(false);
  });

  it('encomenda pública: exige o aceite do aviso de privacidade', () => {
    const base = {
      nomeCliente: 'Maria',
      telefone: '(62) 90000-0000',
      descricao: 'Barra de calça',
      produtoId: '',
    };
    expect(esquemaEncomenda.safeParse({ ...base, consentimento: false }).success).toBe(false);
    expect(esquemaEncomenda.safeParse({ ...base, consentimento: true }).success).toBe(true);
  });
});
