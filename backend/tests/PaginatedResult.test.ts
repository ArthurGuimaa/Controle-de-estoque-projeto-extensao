import { describe, expect, it } from 'vitest';
import { PaginatedResult } from '../src/domain/PaginatedResult.js';

describe('PaginatedResult<T>', () => {
  it('calcula o total de páginas e o deslocamento', () => {
    const r = new PaginatedResult(['a', 'b'], 21, 3, 10);
    expect(r.totalPaginas).toBe(3);
    expect(PaginatedResult.calcularSkip({ pagina: 3, porPagina: 10 })).toBe(20);
  });

  it('transforma os itens mantendo a paginação', () => {
    const r = new PaginatedResult([1, 2], 2, 1, 10).map((n) => n * 10);
    expect(r.toJSON()).toEqual({
      itens: [10, 20],
      total: 2,
      pagina: 1,
      porPagina: 10,
      totalPaginas: 1,
    });
  });

  it('tem pelo menos uma página mesmo sem itens', () => {
    expect(new PaginatedResult([], 0, 1, 10).totalPaginas).toBe(1);
  });
});
