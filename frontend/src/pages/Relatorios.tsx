import { useState } from 'react';
import type { Consumo, EncomendasPorMes, ValorEstoque } from '../api/tipos';
import { Alerta, CabecalhoPagina, Campo, Carregando } from '../components/ui';
import { useRecurso } from '../hooks/useRecurso';
import { formatarMoeda, formatarNumero, formatarQuantidade } from '../utils/formatar';

const hoje = () => new Date().toISOString().slice(0, 10);
/** "2026-11-01" -> "nov." (ou "novembro de 2026" com ano). */
function nomeMes(mes: string, completo = false): string {
  const [ano, m] = mes.split('-').map(Number);
  return new Date(ano, m - 1, 1).toLocaleDateString(
    'pt-BR',
    completo ? { month: 'long', year: 'numeric' } : { month: 'short' },
  );
}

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
  const porMes = useRecurso<EncomendasPorMes>('/relatorios/encomendas-por-mes', { meses: 6 });
  const maiorMes = Math.max(1, ...(porMes.dados?.itens.map((i) => i.recebidas) ?? []));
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
      <section className="cartao">
        <h2>Pedidos recebidos pela página pública</h2>
        <p className="texto-suave">
          Últimos 6 meses. Este número vai no Relatório de Extensão (cadastros feitos pelo público).
        </p>
        <Alerta>{porMes.erro}</Alerta>
        {porMes.carregando && <Carregando />}
        {porMes.dados && (
          <>
            <p className="destaque">{formatarNumero(porMes.dados.total)} pedido(s)</p>
            <div className="grafico-meses" role="img" aria-label="Pedidos recebidos por mês">
              {porMes.dados.itens.map((i) => (
                <div key={i.mes} className="grafico-meses__coluna">
                  <strong>{i.recebidas}</strong>
                  <span
                    className="grafico-meses__barra"
                    style={{ height: `${(i.recebidas / maiorMes) * 100}%` }}
                  />
                  <span className="grafico-meses__rotulo">{nomeMes(i.mes)}</span>
                </div>
              ))}
            </div>
            <table className="tabela">
              <thead>
                <tr>
                  <th>Mês</th>
                  <th>Recebidos</th>
                  <th>Entregues</th>
                  <th>Cancelados</th>
                </tr>
              </thead>
              <tbody>
                {porMes.dados.itens.map((i) => (
                  <tr key={i.mes}>
                    <td data-rotulo="Mês">{nomeMes(i.mes, true)}</td>
                    <td data-rotulo="Recebidos">{i.recebidas}</td>
                    <td data-rotulo="Entregues">{i.entregues}</td>
                    <td data-rotulo="Cancelados">{i.canceladas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </>
  );
}
