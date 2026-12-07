import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Categoria, Material, Pagina } from '../api/tipos';
import { Alerta, CabecalhoPagina, CampoBusca, EsqueletoLista, Paginacao } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useListaPaginada } from '../hooks/useListaPaginada';
import { useRecurso } from '../hooks/useRecurso';
import { formatarMoeda, formatarQuantidade } from '../utils/formatar';
import { useConfirmacao } from '../hooks/useConfirmacao';

export function Materiais() {
  const { confirmar, dialogo } = useConfirmacao();
  const { temPerfil } = useAuth();
  const ehAdmin = temPerfil('ADMIN');
  const [parametros, setParametros] = useSearchParams();
  const apenasBaixos = parametros.get('baixo') === '1';
  const [categoriaId, setCategoriaId] = useState('');
  const [erroAcao, setErroAcao] = useState<string | null>(null);

  const categorias = useRecurso<Pagina<Categoria>>('/categorias', { porPagina: 100 });
  const lista = useListaPaginada<Material>('/materiais', {
    categoriaId: categoriaId || undefined,
    abaixoDoMinimo: apenasBaixos || undefined,
  });

  async function excluir(material: Material) {
    const ok = await confirmar({
      titulo: 'Excluir material',
      mensagem: `Excluir o material "${material.nome}"? O histórico de movimentações é mantido.`,
      textoConfirmar: 'Excluir',
      perigo: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/materiais/${material.id}`);
      lista.recarregar();
    } catch (e) {
      setErroAcao((e as Error).message);
    }
  }

  return (
    <>
      <CabecalhoPagina titulo="Materiais">
        {ehAdmin && (
          <Link to="/materiais/novo" className="botao">
            + Novo material
          </Link>
        )}
      </CabecalhoPagina>

      <div className="filtros">
        <CampoBusca
          valor={lista.busca}
          aoMudar={lista.setBusca}
          placeholder="Buscar por nome, cor ou descrição"
        />
        <select
          value={categoriaId}
          onChange={(e) => setCategoriaId(e.target.value)}
          aria-label="Categoria"
        >
          <option value="">Todas as categorias</option>
          {categorias.dados?.itens.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={apenasBaixos}
            onChange={(e) => setParametros(e.target.checked ? { baixo: '1' } : {})}
          />
          Só estoque baixo
        </label>
      </div>

      <Alerta>{lista.erro ?? erroAcao}</Alerta>
      {lista.carregando && lista.itens.length === 0 && <EsqueletoLista />}

      <table
        className="tabela"
        aria-busy={lista.carregando}
        hidden={lista.carregando && lista.itens.length === 0}
      >
        <thead>
          <tr>
            <th>Material</th>
            <th>Categoria</th>
            <th>Em estoque</th>
            <th>Mínimo</th>
            <th>Custo unit.</th>
            <th aria-label="Ações" />
          </tr>
        </thead>
        <tbody>
          {lista.itens.map((m) => (
            <tr key={m.id} className={m.abaixoDoMinimo ? 'linha--alerta' : ''}>
              <td data-rotulo="Material">
                <Link to={`/materiais/${m.id}`}>
                  <strong>{m.nome}</strong>
                </Link>
                {m.cor && <span className="texto-suave"> · {m.cor}</span>}
              </td>
              <td data-rotulo="Categoria">{m.categoria?.nome}</td>
              <td data-rotulo="Em estoque">
                {formatarQuantidade(m.quantidade, m.unidade)}
                {m.abaixoDoMinimo && <span className="etiqueta-alerta">baixo</span>}
              </td>
              <td data-rotulo="Mínimo">{formatarQuantidade(m.estoqueMinimo, m.unidade)}</td>
              <td data-rotulo="Custo unit.">{formatarMoeda(m.custoUnitario)}</td>
              <td className="acoes">
                <Link to={`/materiais/${m.id}`} className="botao botao--secundario botao--pequeno">
                  Movimentar
                </Link>
                {ehAdmin && (
                  <>
                    <Link
                      to={`/materiais/${m.id}/editar`}
                      className="botao botao--secundario botao--pequeno"
                    >
                      Editar
                    </Link>
                    <button
                      type="button"
                      className="botao botao--perigo botao--pequeno"
                      onClick={() => excluir(m)}
                    >
                      Excluir
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!lista.carregando && lista.itens.length === 0 && (
        <p className="vazio">Nenhum material encontrado.</p>
      )}
      <Paginacao
        pagina={lista.pagina}
        totalPaginas={lista.totalPaginas}
        total={lista.total}
        aoMudar={lista.setPagina}
      />
      {dialogo}
    </>
  );
}
