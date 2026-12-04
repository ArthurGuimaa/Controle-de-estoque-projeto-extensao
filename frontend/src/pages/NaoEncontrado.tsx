import { Link } from 'react-router-dom';

export function NaoEncontrado() {
  return (
    <div className="cartao texto-longo">
      <h1>Página não encontrada</h1>
      <p>O endereço acessado não existe.</p>
      <Link to="/" className="botao">
        Ir para o início
      </Link>
    </div>
  );
}
