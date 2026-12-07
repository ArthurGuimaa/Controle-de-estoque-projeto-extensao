import { Link } from 'react-router-dom';
import type { Material, Pagina, Resumo, StatusEncomenda } from '../api/tipos';
import { Alerta, CabecalhoPagina, Carregando, StatusBadge } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useRecurso } from '../hooks/useRecurso';
import { formatarQuantidade } from '../utils/formatar';

export function Painel() {
  const { usuario } = useAuth();
  const resumo = useRecurso<Resumo>('/relatorios/resumo');
  const baixos = useRecurso<Pagina<Material>>('/materiais', { abaixoDoMinimo: true, porPagina: 8 });
  const porStatus = useRecurso<{ status: StatusEncomenda; total: number }[]>(
    '/relatorios/encomendas-por-status',
  );

  return (
    <>
      <CabecalhoPagina titulo={`Olá, ${usuario?.nome.split(' ')[0]}!`} tituloAba="Painel" />
      <Alerta>{resumo.erro}</Alerta>
      {resumo.dados ? (
        <section className="cards-resumo">
          <Link to="/materiais" className="card-resumo">
            <strong>{resumo.dados.totalMateriais}</strong>
            <span>materiais cadastrados</span>
          </Link>
          <Link to="/materiais?baixo=1" className="card-resumo card-resumo--alerta">
            <strong>{resumo.dados.materiaisAbaixoDoMinimo}</strong>
            <span>com estoque baixo</span>
          </Link>
          <Link to="/encomendas" className="card-resumo">
            <strong>{resumo.dados.encomendasAbertas}</strong>
            <span>encomendas em aberto</span>
          </Link>
          <Link to="/movimentacoes" className="card-resumo">
            <strong>{resumo.dados.movimentacoesUltimos30Dias}</strong>
            <span>movimentações em 30 dias</span>
          </Link>
        </section>
      ) : (
        resumo.carregando && <Carregando />
      )}

      <div className="grade-2">
        <section className="cartao">
          <h2>
            <span aria-hidden="true">⚠️</span> Precisa comprar
          </h2>
          {baixos.carregando && <Carregando />}
          {baixos.dados?.itens.length === 0 && (
            <p className="texto-suave">
              Nenhum material com estoque baixo. <span aria-hidden="true">🎉</span>
            </p>
          )}
          <ul className="lista-simples">
            {baixos.dados?.itens.map((m) => (
              <li key={m.id}>
                <Link to={`/materiais/${m.id}`}>
                  {m.nome}
                  {m.cor && ` (${m.cor})`}
                </Link>
                <span className="texto-alerta">
                  {formatarQuantidade(m.quantidade, m.unidade)} / mín.{' '}
                  {formatarQuantidade(m.estoqueMinimo, m.unidade)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="cartao">
          <h2>
            <span aria-hidden="true">📦</span> Encomendas por situação
          </h2>
          {porStatus.carregando && <Carregando />}
          <ul className="lista-simples">
            {porStatus.dados?.map((s) => (
              <li key={s.status}>
                <Link to={`/encomendas?status=${s.status}`}>
                  <StatusBadge status={s.status} />
                </Link>
                <strong>{s.total}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
