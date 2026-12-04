import { useState } from 'react';
import type { z } from 'zod';
import { ApiError } from '../api/client';

type Erros<T> = Partial<Record<keyof T | 'geral', string>>;

/**
 * Hook de formulário com validação pelo Zod.
 * Guarda os valores digitados, valida ao enviar e mostra as mensagens de erro por campo
 * (inclusive as que vierem da API).
 */
export function useFormulario<TValores extends Record<string, unknown>, TSaida>(
  esquema: z.ZodType<TSaida>,
  valoresIniciais: TValores,
) {
  const [valores, setValores] = useState<TValores>(valoresIniciais);
  const [erros, setErros] = useState<Erros<TValores>>({});
  const [enviando, setEnviando] = useState(false);

  function alterar<K extends keyof TValores>(campo: K, valor: TValores[K]) {
    setValores((v) => ({ ...v, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: undefined, geral: undefined }));
  }

  function validar(): TSaida | null {
    const resultado = esquema.safeParse(valores);
    if (resultado.success) {
      setErros({});
      return resultado.data;
    }
    const novos: Erros<TValores> = {};
    for (const problema of resultado.error.issues) {
      const campo = String(problema.path[0] ?? 'geral') as keyof TValores;
      novos[campo] ??= problema.message;
    }
    setErros(novos);
    return null;
  }

  /** Valida e, se estiver tudo certo, chama `acao`. Erros da API aparecem no formulário. */
  async function enviar(acao: (dados: TSaida) => Promise<void>) {
    const dados = validar();
    if (!dados) return;
    setEnviando(true);
    try {
      await acao(dados);
    } catch (e) {
      if (e instanceof ApiError) {
        setErros({ ...(e.errosPorCampo as Erros<TValores>), geral: e.message });
      } else {
        setErros({ geral: 'Erro inesperado. Tente novamente.' } as Erros<TValores>);
      }
    } finally {
      setEnviando(false);
    }
  }

  return {
    valores,
    erros,
    enviando,
    alterar,
    enviar,
    redefinir: (novos: TValores = valoresIniciais) => {
      setValores(novos);
      setErros({});
    },
  };
}
