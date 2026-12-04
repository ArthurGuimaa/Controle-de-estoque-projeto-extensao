import { useState } from 'react';
import type { Pagina } from '../api/tipos';
import { useDebounce } from './useDebounce';
import { useRecurso } from './useRecurso';

type Filtros = Record<string, string | number | boolean | undefined>;

/**
 * Hook genérico para listagens com busca e paginação.
 * Ex.: const lista = useListaPaginada<Material>('/materiais', { categoriaId });
 */
export function useListaPaginada<T>(caminho: string, filtros: Filtros = {}, porPagina = 10) {
  const [estado, setEstado] = useState({ busca: '', pagina: 1, filtrosChave: '' });
  const filtrosChave = JSON.stringify(filtros);
  // se os filtros mudarem, volta para a primeira página
  const pagina = estado.filtrosChave === filtrosChave ? estado.pagina : 1;
  const buscaAtrasada = useDebounce(estado.busca);

  const { dados, erro, carregando, recarregar } = useRecurso<Pagina<T>>(caminho, {
    ...filtros,
    busca: buscaAtrasada,
    pagina,
    porPagina,
  });

  return {
    itens: dados?.itens ?? [],
    total: dados?.total ?? 0,
    totalPaginas: dados?.totalPaginas ?? 1,
    pagina,
    busca: estado.busca,
    carregando,
    erro,
    recarregar,
    setBusca: (busca: string) => setEstado({ busca, pagina: 1, filtrosChave }),
    setPagina: (nova: number) => setEstado((e) => ({ ...e, pagina: nova, filtrosChave })),
  };
}
