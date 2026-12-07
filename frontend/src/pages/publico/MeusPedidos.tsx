import { Link } from 'react-router-dom';
import type { EncomendaDoCliente, StatusEncomenda } from '../../api/tipos';
import { Alerta, EsqueletoLista, Paginacao, StatusBadge } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useListaPaginada } from '../../hooks/useListaPaginada';
import { useTitulo } from '../../hooks/useTitulo';
import { formatarData } from '../../utils/formatar';

/** Explicação de cada situação, na linguagem do cliente. */
const DESCRICAO_STATUS: Record<StatusEncomenda, string> = {
  RECEBIDA: 'Recebemos seu pedido e vamos entrar em contato para combinar os detalhes.',
  EM_PRODUCAO: 'Sua peça está sendo feita.',
  PRONTA: 'Sua peça está pronta! Combine a retirada ou entrega com a gente.',
  ENTREGUE: 'Pedido entregue. Obrigado pela preferência!',
  CANCELADA: 'Este pedido foi cancelado. Em caso de dúvida, fale com a gente.',
};

/** O cliente logado acompanha os próprios pedidos. */
export function MeusPedidos() {
  useTitulo('Meus pedidos');
  const { usuario } = useAuth();
  const lista = useListaPaginada<EncomendaDoCliente>('/cliente/encomendas', {}, 5);

  return (
    <section className="cartao texto-longo">
      <div className="cabecalho-pagina">
        <h1>Meus pedidos</h1>
        <Link to="/#encomenda" className="botao">
          + Fazer um pedido
        </Link>
      </div>
      <p className="texto-suave">
        Olá, {usuario?.nome.split(' ')[0]}! Aqui você acompanha a situação de cada pedido. O ateliê
        fala com você pelo telefone {usuario?.telefone ?? 'da sua conta'}.{' '}
        <Link to="/conta">Minha conta e senha</Link>
      </p>

      <Alerta>{lista.erro}</Alerta>
      {lista.carregando && lista.itens.length === 0 && <EsqueletoLista linhas={3} />}

      {!lista.carregando && lista.itens.length === 0 && !lista.erro && (
        <p className="vazio">
          Você ainda não fez nenhum pedido. <Link to="/#encomenda">Fazer o primeiro pedido</Link>
        </p>
      )}

      <ul className="lista-pedidos" aria-busy={lista.carregando}>
        {lista.itens.map((p) => (
          <li key={p.id} className="lista-pedidos__item">
            <div className="lista-pedidos__topo">
              <strong>
                Pedido nº {p.id}
                {p.produto && ` · ${p.produto.nome}`}
              </strong>
              <StatusBadge status={p.status} />
            </div>
            <p>{p.descricao}</p>
            <p className="texto-suave">
              Feito em {formatarData(p.criadoEm, false)} · {DESCRICAO_STATUS[p.status]}
            </p>
          </li>
        ))}
      </ul>

      {lista.total > 0 && (
        <Paginacao
          pagina={lista.pagina}
          totalPaginas={lista.totalPaginas}
          total={lista.total}
          aoMudar={lista.setPagina}
        />
      )}
    </section>
  );
}
