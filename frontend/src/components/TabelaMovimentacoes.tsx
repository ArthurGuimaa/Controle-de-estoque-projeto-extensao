import { Link } from 'react-router-dom';
import type { Movimentacao } from '../api/tipos';
import { TIPOS_MOVIMENTACAO, formatarData, formatarNumero } from '../utils/formatar';

interface Props {
  itens: Movimentacao[];
  mostrarMaterial?: boolean;
  /** Enquanto busca a próxima página, a tabela atual fica esmaecida. */
  atualizando?: boolean;
}

export function TabelaMovimentacoes({ itens, mostrarMaterial = true, atualizando = false }: Props) {
  if (itens.length === 0) return <p className="vazio">Nenhuma movimentação encontrada.</p>;
  return (
    <table className="tabela" aria-busy={atualizando}>
      <thead>
        <tr>
          <th>Data</th>
          {mostrarMaterial && <th>Material</th>}
          <th>Tipo</th>
          <th>Quantidade</th>
          <th>Saldo</th>
          <th>Motivo</th>
          <th>Quem</th>
        </tr>
      </thead>
      <tbody>
        {itens.map((mov) => (
          <tr key={mov.id}>
            <td data-rotulo="Data">{formatarData(mov.criadoEm)}</td>
            {mostrarMaterial && (
              <td data-rotulo="Material">
                <Link to={`/materiais/${mov.materialId}`}>{mov.material?.nome}</Link>
              </td>
            )}
            <td data-rotulo="Tipo">
              <span className={`tipo tipo--${mov.tipo.toLowerCase()}`}>
                {TIPOS_MOVIMENTACAO[mov.tipo]}
              </span>
            </td>
            <td data-rotulo="Quantidade">
              {mov.tipo === 'ENTRADA' ? '+' : mov.tipo === 'SAIDA' ? '−' : '='}
              {formatarNumero(mov.quantidade)}
            </td>
            <td data-rotulo="Saldo">
              {formatarNumero(mov.saldoAnterior)} →{' '}
              <strong>{formatarNumero(mov.saldoPosterior)}</strong>
            </td>
            <td data-rotulo="Motivo">{mov.motivo ?? '—'}</td>
            <td data-rotulo="Quem">{mov.usuario?.nome}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
