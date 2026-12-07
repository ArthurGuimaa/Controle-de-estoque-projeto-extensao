import { useEffect } from 'react';
import { NOME_ATELIE } from '../utils/config';

/** Define o título da aba do navegador, ex.: "Materiais · Ateliê de Costura". */
export function useTitulo(titulo?: string) {
  useEffect(() => {
    const anterior = document.title;
    document.title = titulo ? `${titulo} · ${NOME_ATELIE}` : NOME_ATELIE;
    return () => {
      document.title = anterior;
    };
  }, [titulo]);
}
