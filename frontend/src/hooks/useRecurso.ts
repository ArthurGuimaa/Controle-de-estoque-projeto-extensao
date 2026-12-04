import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';

type Parametros = Record<string, string | number | boolean | undefined | null>;

interface Resultado<T> {
  chave: string;
  dados: T | null;
  erro: string | null;
}

/**
 * Busca dados da API (GET) e refaz a busca quando o caminho ou os parâmetros mudam.
 * Passe `null` como caminho para não buscar nada.
 */
export function useRecurso<T>(caminho: string | null, parametros?: Parametros) {
  const chave = caminho ? `${caminho}?${JSON.stringify(parametros ?? {})}` : '';
  const [versao, setVersao] = useState(0);
  const [resultado, setResultado] = useState<Resultado<T>>({ chave: '', dados: null, erro: null });

  useEffect(() => {
    if (!caminho) return;
    let ativo = true;
    const parametrosAtuais = JSON.parse(chave.slice(caminho.length + 1)) as Parametros;
    api
      .get<T>(caminho, parametrosAtuais)
      .then((dados) => ativo && setResultado({ chave, dados, erro: null }))
      .catch(
        (e: Error) =>
          ativo && setResultado((anterior) => ({ chave, dados: anterior.dados, erro: e.message })),
      );
    return () => {
      ativo = false;
    };
  }, [caminho, chave, versao]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  return {
    dados: resultado.dados,
    erro: resultado.chave === chave ? resultado.erro : null,
    carregando: Boolean(caminho) && resultado.chave !== chave,
    recarregar,
  };
}
