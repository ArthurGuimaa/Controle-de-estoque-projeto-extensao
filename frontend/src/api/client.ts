const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';
const CHAVE_TOKEN = 'estoque-costura:token';

export interface DetalheErro {
  campo: string;
  mensagem: string;
}

/** Erro devolvido pela API, com a mensagem pronta para mostrar ao usuário. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly detalhes?: unknown,
  ) {
    super(message);
  }

  /** Erros de validação por campo (quando a API manda a lista). */
  get errosPorCampo(): Record<string, string> {
    if (!Array.isArray(this.detalhes)) return {};
    return Object.fromEntries((this.detalhes as DetalheErro[]).map((d) => [d.campo, d.mensagem]));
  }
}

export const tokenStorage = {
  obter: () => localStorage.getItem(CHAVE_TOKEN),
  salvar: (token: string) => localStorage.setItem(CHAVE_TOKEN, token),
  remover: () => localStorage.removeItem(CHAVE_TOKEN),
};

/** Chamado quando a sessão expira (o AuthContext registra o que fazer). */
let aoExpirarSessao: () => void = () => undefined;
export function definirAoExpirarSessao(callback: () => void) {
  aoExpirarSessao = callback;
}

type Parametros = Record<string, string | number | boolean | undefined | null>;

function montarUrl(caminho: string, parametros?: Parametros): string {
  const query = new URLSearchParams();
  Object.entries(parametros ?? {}).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') query.set(chave, String(valor));
  });
  const texto = query.toString();
  return `${BASE_URL}${caminho}${texto ? `?${texto}` : ''}`;
}

/** Mensagem quando a resposta não traz o campo "erro" (ex.: a API nem chegou a responder). */
function mensagemPadrao(status: number): string {
  if (status >= 500)
    return (
      'O servidor não está respondendo agora. Tente de novo em instantes. ' +
      '(Se você estiver rodando o sistema no computador, use "npm run dev" na pasta do projeto.)'
    );
  if (status === 404) return 'Não encontrado.';
  return 'Erro inesperado.';
}

async function requisicao<T>(
  metodo: string,
  caminho: string,
  corpo?: unknown,
  parametros?: Parametros,
): Promise<T> {
  const token = tokenStorage.obter();
  let resposta: Response;
  try {
    resposta = await fetch(montarUrl(caminho, parametros), {
      method: metodo,
      headers: {
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ApiError('Não foi possível falar com o servidor. Verifique a conexão.', 0);
  }

  if (resposta.status === 204) return undefined as T;
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    if (resposta.status === 401 && token) aoExpirarSessao();
    throw new ApiError(
      dados.erro ?? mensagemPadrao(resposta.status),
      resposta.status,
      dados.detalhes,
    );
  }
  return dados as T;
}

export const api = {
  get: <T>(caminho: string, parametros?: Parametros) =>
    requisicao<T>('GET', caminho, undefined, parametros),
  post: <T>(caminho: string, corpo?: unknown) => requisicao<T>('POST', caminho, corpo ?? {}),
  put: <T>(caminho: string, corpo: unknown) => requisicao<T>('PUT', caminho, corpo),
  patch: <T>(caminho: string, corpo: unknown) => requisicao<T>('PATCH', caminho, corpo),
  delete: <T = void>(caminho: string) => requisicao<T>('DELETE', caminho),
};
