import { describe, expect, it } from 'vitest';
import {
  esquemaCadastro,
  esquemaEditarUsuario,
  esquemaEncomenda,
  esquemaMaterial,
  esquemaMovimentacao,
} from './esquemas';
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

  it('encomenda do cliente: exige descrever o pedido', () => {
    expect(esquemaEncomenda.safeParse({ descricao: 'Oi', produtoId: '' }).success).toBe(false);
    const ok = esquemaEncomenda.safeParse({ descricao: 'Barra de calça', produtoId: '3' });
    expect(ok.success && ok.data).toEqual({ descricao: 'Barra de calça', produtoId: 3 });
  });

  it('cadastro do cliente: exige o aceite da privacidade e senhas iguais', () => {
    const base = {
      nome: 'Maria',
      email: 'maria@exemplo.com',
      telefone: '(62) 90000-0000',
      senha: 'senha-forte',
      confirmacao: 'senha-forte',
      consentimento: true,
    };
    expect(esquemaCadastro.safeParse(base).success).toBe(true);
    expect(esquemaCadastro.safeParse({ ...base, consentimento: false }).success).toBe(false);
    const diferente = esquemaCadastro.safeParse({ ...base, confirmacao: 'outra-senha' });
    expect(diferente.error?.issues[0].path).toEqual(['confirmacao']);
  });

  it('edição de usuário: telefone é opcional (vazio vira null)', () => {
    const ok = esquemaEditarUsuario.safeParse({ nome: 'Erica', email: 'e@x.com', telefone: '' });
    expect(ok.success && ok.data.telefone).toBe(null);
    const ruim = esquemaEditarUsuario.safeParse({
      nome: 'Erica',
      email: 'e@x.com',
      telefone: 'abc',
    });
    expect(ruim.success).toBe(false);
  });
});
