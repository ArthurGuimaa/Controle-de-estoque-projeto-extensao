import { beforeEach, describe, expect, it } from 'vitest';
import {
  AcessoNegadoError,
  EstoqueInsuficienteError,
  NaoEncontradoError,
  RegraDeNegocioError,
} from '../src/domain/erros.js';
import { MovimentacaoService } from '../src/services/MovimentacaoService.js';
import {
  ADMIN,
  MaterialMemoria,
  MovimentacaoMemoria,
  OPERADOR,
  UnitOfWorkMemoria,
} from './fakes.js';

describe('MovimentacaoService', () => {
  let materiais: MaterialMemoria;
  let movimentacoes: MovimentacaoMemoria;
  let service: MovimentacaoService;
  let materialId: number;

  beforeEach(async () => {
    materiais = new MaterialMemoria();
    movimentacoes = new MovimentacaoMemoria();
    service = new MovimentacaoService(
      movimentacoes,
      new UnitOfWorkMemoria({ materiais, movimentacoes }),
    );
    const linha = await materiais.criar({
      nome: 'Linha branca',
      unidade: 'CARRETEL',
      estoqueMinimo: 2,
      custoUnitario: 6.5,
      categoriaId: 1,
      quantidadeInicial: 5,
    });
    materialId = linha.id;
  });

  it('registra uma entrada, atualiza o saldo e guarda o histórico', async () => {
    const mov = await service.registrar({ materialId, tipo: 'ENTRADA', quantidade: 3 }, OPERADOR);
    expect(mov.saldoAnterior).toBe(5);
    expect(mov.saldoPosterior).toBe(8);
    expect(mov.usuarioId).toBe(OPERADOR.id);
    expect((await materiais.buscarPorId(materialId))?.quantidade).toBe(8);
  });

  it('marca o material como abaixo do mínimo depois de uma saída', async () => {
    await service.registrar({ materialId, tipo: 'SAIDA', quantidade: 4 }, OPERADOR);
    const material = await materiais.buscarPorId(materialId);
    expect(material?.quantidade).toBe(1);
    expect(material?.abaixoDoMinimo).toBe(true);
  });

  it('não deixa sair mais do que existe e não altera nada', async () => {
    await expect(
      service.registrar({ materialId, tipo: 'SAIDA', quantidade: 6 }, OPERADOR),
    ).rejects.toThrow(EstoqueInsuficienteError);
    expect((await materiais.buscarPorId(materialId))?.quantidade).toBe(5);
    expect(movimentacoes.itens.size).toBe(0);
  });

  it('operador não pode fazer ajuste de estoque', async () => {
    await expect(
      service.registrar(
        { materialId, tipo: 'AJUSTE', quantidade: 1, motivo: 'Contagem' },
        OPERADOR,
      ),
    ).rejects.toThrow(AcessoNegadoError);
  });

  it('administrador pode ajustar o estoque', async () => {
    const mov = await service.registrar(
      { materialId, tipo: 'AJUSTE', quantidade: 2, motivo: 'Contagem' },
      ADMIN,
    );
    expect(mov.saldoPosterior).toBe(2);
  });

  it('material inexistente gera NaoEncontradoError', async () => {
    await expect(
      service.registrar({ materialId: 999, tipo: 'ENTRADA', quantidade: 1 }, ADMIN),
    ).rejects.toThrow(NaoEncontradoError);
  });

  it('material desativado não recebe movimentações', async () => {
    materiais.itens.get(materialId)!.ativo = false;
    await expect(
      service.registrar({ materialId, tipo: 'ENTRADA', quantidade: 1 }, ADMIN),
    ).rejects.toThrow(RegraDeNegocioError);
  });
});
