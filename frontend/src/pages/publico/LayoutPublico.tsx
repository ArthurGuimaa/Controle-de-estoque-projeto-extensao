import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { CONTATO_ATELIE, NOME_ATELIE } from '../../utils/config';
import { PERFIS_EQUIPE } from '../../utils/formatar';

export function LayoutPublico() {
  const { usuario, sair, temPerfil } = useAuth();
  const ehEquipe = temPerfil(...PERFIS_EQUIPE);

  return (
    <div className="publico">
      <header className="publico__topo">
        <Link to="/" className="publico__marca">
          <span aria-hidden="true">🧵</span> {NOME_ATELIE}
        </Link>
        <nav aria-label="Menu da vitrine">
          <a href="/#encomenda">Fazer pedido</a>
          {ehEquipe ? (
            <Link to="/painel">Área interna</Link>
          ) : (
            <Link to="/meus-pedidos">Meus pedidos</Link>
          )}
          {usuario ? (
            <button type="button" className="link-botao link-suave" onClick={sair}>
              Sair
            </button>
          ) : (
            <Link to="/login">Entrar</Link>
          )}
        </nav>
      </header>
      <main className="publico__conteudo">
        <Outlet />
      </main>
      <footer className="publico__rodape">
        <p>
          {NOME_ATELIE}
          {CONTATO_ATELIE && ` · ${CONTATO_ATELIE}`}
        </p>
        <Link to="/privacidade">Aviso de privacidade</Link>
      </footer>
    </div>
  );
}
