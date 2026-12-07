import { Link, useParams } from 'react-router-dom';
import type { Material, Movimentacao } from '../api/tipos';
import { FormMovimentacao } from '../components/FormMovimentacao';
import { TabelaMovimentacoes } from '../components/TabelaMovimentacoes';
import { Alerta, CabecalhoPagina, Carregando, Paginacao } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useListaPaginada } from '../hooks/useListaPaginada';
import { useRecurso } from '../hooks/useRecurso';
import { UNIDADES, formatarMoeda, formatarQuantidade } from '../utils/formatar';

export function MaterialDetalhe() {
  const { id } = useParams();
  const { temPerfil } = useAuth();
  const material = useRecurso<Material>(`/materiais/${id}`);
  const historico = useListaPaginada<Movimentacao>('/movimentacoes', { materialId: Number(id) });
  const m = material.dados;

  if (!m) return material.erro ? <Alerta>{material.erro}</Alerta> : <Carregando />;

  return (
    <>
      <CabecalhoPagina titulo={`${m.nome}${m.cor ? ` · ${m.cor}` : ''}`}>
        {temPerfil('ADMIN') && (
          <Link to={`/materiais/${m.id}/editar`} className="botao botao--secundario">
            Editar
          </Link>
        )}
      </CabecalhoPagina>

      <div className="grade-2">
        <section className="cartao">
          <div className={`saldo ${m.abaixoDoMinimo ? 'saldo--alerta' : ''}`}>
            <span>Em estoque</span>
            <strong>{formatarQuantidade(m.quantidade, m.unidade)}</strong>
            {m.abaixoDoMinimo && (
              <span>
                <span aria-hidden="true">⚠️</span> Abaixo do mínimo — hora de comprar
              </span>
            )}
          </div>
          <dl className="detalhes">
            <dt>Categoria</dt>
            <dd>{m.categoria?.nome}</dd>
            <dt>Unidade</dt>
            <dd>{UNIDADES[m.unidade].nome}</dd>
            <dt>Estoque mínimo</dt>
            <dd>{formatarQuantidade(m.estoqueMinimo, m.unidade)}</dd>
            <dt>Custo unitário</dt>
            <dd>{formatarMoeda(m.custoUnitario)}</dd>
            <dt>Valor em estoque</dt>
            <dd>{formatarMoeda(m.quantidade * m.custoUnitario)}</dd>
            <dt>Fornecedores</dt>
            <dd>{m.fornecedores.map((f) => f.nome).join(', ') || '—'}</dd>
            {m.descricao && (
              <>
                <dt>Descrição</dt>
                <dd>{m.descricao}</dd>
              </>
            )}
          </dl>
        </section>
        <section className="cartao">
          <h2>Registrar movimentação</h2>
          <FormMovimentacao
            material={m}
            aoSalvar={() => {
              material.recarregar();
              historico.recarregar();
            }}
          />
        </section>
      </div>

      <section className="cartao">
        <h2>Histórico</h2>
        <Alerta>{historico.erro}</Alerta>
        <TabelaMovimentacoes itens={historico.itens} mostrarMaterial={false} />
        <Paginacao
          pagina={historico.pagina}
          totalPaginas={historico.totalPaginas}
          total={historico.total}
          aoMudar={historico.setPagina}
        />
      </section>
    </>
  );
}
