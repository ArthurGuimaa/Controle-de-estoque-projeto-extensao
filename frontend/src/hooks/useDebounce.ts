import { useEffect, useState } from 'react';

/** Devolve o valor só depois que ele parar de mudar por `atraso` ms (evita uma busca a cada tecla). */
export function useDebounce<T>(valor: T, atraso = 400): T {
  const [atrasado, setAtrasado] = useState(valor);
  useEffect(() => {
    const id = setTimeout(() => setAtrasado(valor), atraso);
    return () => clearTimeout(id);
  }, [valor, atraso]);
  return atrasado;
}
