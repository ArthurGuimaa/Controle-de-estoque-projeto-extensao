import { beforeEach, describe, expect, it } from 'vitest';
import {
  EstoqueInsuficienteError,
  RegraDeNegocioError,
  ValidacaoError,
} from '../src/domain/erros.js';
import { ProdutoService } from '../src/services/ProdutoService.js';
import {
  MaterialMemoria,
  MovimentacaoMemoria,
  OPERADOR,
  ProdutoMemoria,
  UnitOfWorkMemoria,
} from './fakes.js';

describe('ProdutoService — produção com baixa da ficha técnica', () => {
  let materiais: MaterialMemoria;
  let movimentacoes: MovimentacaoMemoria;
  let produtos: ProdutoMemoria;
  let service: ProdutoService;
  let tecidoId: number;
  let ziperId: number;

  beforeEach(async () => {
    materiais = new MaterialMemoria();
    movimentacoes = new MovimentacaoMemoria();
    produtos = new ProdutoMemoria(materiais);
    service = new ProdutoService(
      produtos,
      materiais,
      new UnitOfWorkMemoria({ materiais, movimentacoes }),
    );
    const base = { estoqueMinimo: 0, custoUnitario: 1, categoriaId: 1 };
    tecidoId = (
      await materiais.criar({ ...base, nome: 'Tecido', unidade: 'METRO', quantidadeInicial: 10 })
    ).id;
    ziperId = (
      await materiais.criar({ ...base, nome: 'Zíper', unidade: 'UNIDADE', quantidadeInicial: 3 })
    ).id;
  });

  async function criarVestido() {
    return service.criar({
      nome: 'Vestido',
      visivelPublico: true,
      materiais: [
        { materialId: tecidoId, quantidade: 2.5 },
        { materialId: ziperId, quantidade: 1 },
      ],
    });
  }

  it('baixa todos os materiais proporcionalmente à quantidade de peças', async () => {
    const vestido = await criarVestido();
    const movs = await service.registrarProducao(vestido.id, 2, OPERADOR);
    expect(movs).toHaveLength(2);
    expect((await materiais.buscarPorId(tecidoId))?.quantidade).toBe(5);
    expect((await materiais.buscarPorId(ziperId))?.quantidade).toBe(1);
    expect(movs.every((m) => m.produtoId === vestido.id && m.tipo === 'SAIDA')).toBe(true);
  });

  it('se faltar um material, nenhum material é baixado (transação)', async () => {
    const vestido = await criarVestido();
    // 4 vestidos precisam de 10 m de tecido (ok) e 4 zíperes (só há 3)
    await expect(service.registrarProducao(vestido.id, 4, OPERADOR)).rejects.toThrow(
      EstoqueInsuficienteError,
    );
    expect((await materiais.buscarPorId(tecidoId))?.quantidade).toBe(10);
    expect((await materiais.buscarPorId(ziperId))?.quantidade).toBe(3);
    expect(movimentacoes.itens.size).toBe(0);
  });

  it('não registra produção de produto sem ficha técnica', async () => {
    const conserto = await service.criar({ nome: 'Conserto', visivelPublico: true, materiais: [] });
    await expect(service.registrarProducao(conserto.id, 1, OPERADOR)).rejects.toThrow(
      RegraDeNegocioError,
    );
  });

  it('rejeita quantidade de peças inválida', async () => {
    const vestido = await criarVestido();
    await expect(service.registrarProducao(vestido.id, 0, OPERADOR)).rejects.toThrow(
      ValidacaoError,
    );
    await expect(service.registrarProducao(vestido.id, 1.5, OPERADOR)).rejects.toThrow(
      ValidacaoError,
    );
  });

  it('não aceita o mesmo material duas vezes na ficha técnica', async () => {
    await expect(
      service.criar({
        nome: 'Duplicado',
        visivelPublico: true,
        materiais: [
          { materialId: tecidoId, quantidade: 1 },
          { materialId: tecidoId, quantidade: 2 },
        ],
      }),
    ).rejects.toThrow(ValidacaoError);
  });

  it('o catálogo público só mostra produtos visíveis e esconde a ficha técnica', async () => {
    await criarVestido();
    await service.criar({ nome: 'Rascunho', visivelPublico: false, materiais: [] });
    const pagina = await service.listarPublicos({ pagina: 1, porPagina: 10 });
    expect(pagina.itens.map((p) => p.nome)).toEqual(['Vestido']);
    expect(pagina.itens[0]).not.toHaveProperty('materiais');
  });
});
