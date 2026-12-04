export interface ParametrosPaginacao {
  pagina: number;
  porPagina: number;
}

export interface FiltroBusca extends ParametrosPaginacao {
  busca?: string;
}

/** Resposta paginada genérica, usada por todas as listagens da API. */
export class PaginatedResult<T> {
  constructor(
    readonly itens: T[],
    readonly total: number,
    readonly pagina: number,
    readonly porPagina: number,
  ) {}

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.total / this.porPagina));
  }

  map<U>(transformar: (item: T) => U): PaginatedResult<U> {
    return new PaginatedResult(
      this.itens.map(transformar),
      this.total,
      this.pagina,
      this.porPagina,
    );
  }

  static calcularSkip(parametros: ParametrosPaginacao): number {
    return (parametros.pagina - 1) * parametros.porPagina;
  }

  toJSON() {
    return {
      itens: this.itens,
      total: this.total,
      pagina: this.pagina,
      porPagina: this.porPagina,
      totalPaginas: this.totalPaginas,
    };
  }
}
