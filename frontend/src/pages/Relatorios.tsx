import { useState } from 'react';
import type { Consumo, ValorEstoque } from '../api/tipos';
import { Alerta, CabecalhoPagina, Campo, Carregando } from '../components/ui';
import { useRecurso } from '../hooks/useRecurso';
import { formatarMoeda, formatarNumero, formatarQuantidade } from '../utils/formatar';

const hoje = () => new Date().toISOString().slice(0, 10);
const diasAtras = (dias: number) =>
  new Date(Date.now() - dias * 86_400_000).toISOString().slice(0, 10);

/** Relatórios gerenciais (somente administrador). */
export function Relatorios() {
  const [inicio, setInicio] = useState(diasAtras(30));
  const [fim, setFim] = useState(hoje());
  const valor = useRecurso<ValorEstoque>('/relatorios/valor-estoque');
  const consumo = useRecurso<Consumo>('/relatorios/consumo', {
    inicio: inicio ? `${inicio}T00:00:00` : undefined,
    fim: fim ? `${fim}T23:59:59` : undefined,
    limite: 15,
  });
  const maiorValor = Math.max(1, ...(valor.dados?.categorias.map((c) => c.valorTotal) ?? []));

  return (
    <>
      <CabecalhoPagina titulo="Relatórios">
        <button type="button" className="botao botao--secundario" onClick={() => window.print()}>
          🖨️ Imprimir
        </button>
      </CabecalhoPagina>

      <section className="cartao">
        <h2>Dinheiro parado no estoque</h2>
        <Alerta>{valor.erro}</Alerta>
        {valor.carregando && <Carregando />}
        {valor.dados && (
          <>
            <p className="destaque">{formatarMoeda(valor.dados.valorTotal)}</p>
            <table className="tabela">
              <thead>
                <tr>
                  <th>Categoria</th>
                  <th>Materiais</th>
                  <th>Valor</th>
                  <th aria-label="Gráfico" />
                </tr>
              </thead>
              <tbody>
                {valor.dados.categorias.map((c) => (
                  <tr key={c.categoriaId}>
                    <td data-rotulo="Categoria">{c.categoria}</td>
                    <td data-rotulo="Materiais">{c.totalMateriais}</td>
                    <td data-rotulo="Valor">{formatarMoeda(c.valorTotal)}</td>
                    <td className="barra-celula" aria-hidden="true">
                      <span
                        className="barra"
                        style={{ width: `${(c.valorTotal / maiorValor) * 100}%` }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      <section className="cartao">
        <h2>Materiais mais usados no período</h2>
        <div className="filtros">
          <Campo rotulo="De">
            <input
              type="date"
              value={inicio}
              max={fim}
              onChange={(e) => setInicio(e.target.value)}
            />
          </Campo>
          <Campo rotulo="Até">
            <input type="date" value={fim} min={inicio} onChange={(e) => setFim(e.target.value)} />
          </Campo>
        </div>
        <Alerta>{consumo.erro}</Alerta>
        {consumo.carregando && <Carregando />}
        {consumo.dados?.itens.length === 0 && <p className="vazio">Nenhuma saída no período.</p>}
        {consumo.dados && consumo.dados.itens.length > 0 && (
          <table className="tabela">
            <thead>
              <tr>
                <th>Material</th>
                <th>Quantidade usada</th>
                <th>Nº de saídas</th>
                <th>Custo estimado</th>
              </tr>
            </thead>
            <tbody>
              {consumo.dados.itens.map((i) => (
                <tr key={i.materialId}>
                  <td data-rotulo="Material">{i.material}</td>
                  <td data-rotulo="Quantidade usada">
                    {formatarQuantidade(i.quantidadeConsumida, i.unidade)}
                  </td>
                  <td data-rotulo="Nº de saídas">{formatarNumero(i.numeroSaidas)}</td>
                  <td data-rotulo="Custo estimado">{formatarMoeda(i.custoEstimado)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3}>Total</td>
                <td>
                  {formatarMoeda(consumo.dados.itens.reduce((s, i) => s + i.custoEstimado, 0))}
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </section>
    </>
  );
}
