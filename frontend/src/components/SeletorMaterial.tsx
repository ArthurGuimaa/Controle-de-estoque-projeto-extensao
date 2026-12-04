import { useState } from 'react';
import type { Material, Pagina } from '../api/tipos';
import { useDebounce } from '../hooks/useDebounce';
import { useRecurso } from '../hooks/useRecurso';
import { formatarQuantidade } from '../utils/formatar';

interface Props {
  valor: Material | null;
  aoEscolher: (material: Material | null) => void;
  ignorarIds?: number[];
}

/** Campo para achar um material digitando parte do nome (funciona bem com muitos materiais). */
export function SeletorMaterial({ valor, aoEscolher, ignorarIds = [] }: Props) {
  const [busca, setBusca] = useState('');
  const buscaAtrasada = useDebounce(busca, 300);
  const { dados } = useRecurso<Pagina<Material>>('/materiais', {
    busca: buscaAtrasada,
    porPagina: 20,
  });
  const opcoes = (dados?.itens ?? []).filter((m) => !ignorarIds.includes(m.id));

  return (
    <div className="seletor">
      <input
        type="search"
        placeholder="Digite para buscar o material..."
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        aria-label="Buscar material"
      />
      <select
        value={valor?.id ?? ''}
        onChange={(e) => aoEscolher(opcoes.find((m) => m.id === Number(e.target.value)) ?? null)}
        aria-label="Material"
      >
        <option value="">Selecione o material</option>
        {valor && !opcoes.some((m) => m.id === valor.id) && (
          <option value={valor.id}>{valor.nome}</option>
        )}
        {opcoes.map((m) => (
          <option key={m.id} value={m.id}>
            {m.nome}
            {m.cor ? ` (${m.cor})` : ''} — {formatarQuantidade(m.quantidade, m.unidade)}
          </option>
        ))}
      </select>
    </div>
  );
}
