import { Link, Outlet } from 'react-router-dom';
import { CONTATO_ATELIE, NOME_ATELIE } from '../../utils/config';

export function LayoutPublico() {
  return (
    <div className="publico">
      <header className="publico__topo">
        <Link to="/" className="publico__marca">
          🧵 {NOME_ATELIE}
        </Link>
        <nav>
          <a href="/#encomenda">Fazer pedido</a>
          <a href="/#acompanhar">Acompanhar pedido</a>
          <Link to="/login" className="link-suave">
            Área interna
          </Link>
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
