/**
 * Erros de domínio. Cada classe sabe qual status HTTP representa, e o
 * middleware de erros usa isso de forma polimórfica para montar a resposta.
 */
export abstract class DomainError extends Error {
  abstract readonly statusCode: number;

  constructor(
    message: string,
    readonly detalhes?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidacaoError extends DomainError {
  readonly statusCode = 400;
}

export class NaoAutenticadoError extends DomainError {
  readonly statusCode = 401;

  constructor(message = 'É preciso fazer login para continuar.') {
    super(message);
  }
}

export class AcessoNegadoError extends DomainError {
  readonly statusCode = 403;

  constructor(message = 'Seu perfil não tem permissão para esta ação.') {
    super(message);
  }
}

export class NaoEncontradoError extends DomainError {
  readonly statusCode = 404;

  constructor(recurso: string, id?: number | string) {
    super(
      id === undefined ? `${recurso} não encontrado(a).` : `${recurso} #${id} não encontrado(a).`,
    );
  }
}

export class ConflitoError extends DomainError {
  readonly statusCode = 409;
}

export class RegraDeNegocioError extends DomainError {
  readonly statusCode = 422;
}

const formatar = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

export class EstoqueInsuficienteError extends RegraDeNegocioError {
  constructor(
    readonly material: string,
    readonly disponivel: number,
    readonly solicitado: number,
  ) {
    super(
      `Estoque insuficiente de "${material}": disponível ${formatar(disponivel)}, solicitado ${formatar(solicitado)}.`,
      { material, disponivel, solicitado },
    );
  }
}
