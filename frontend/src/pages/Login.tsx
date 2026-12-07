import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alerta, Campo } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useFormulario } from '../hooks/useFormulario';
import { useTitulo } from '../hooks/useTitulo';
import { NOME_ATELIE } from '../utils/config';
import { esquemaLogin } from '../utils/esquemas';
import { destinoAposEntrar } from '../utils/rotas';

/** Login único: clientes vão para os pedidos deles; a equipe vai para a área interna. */
export function Login() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const pedido = (local.state as { de?: string } | null)?.de;
  const form = useFormulario(esquemaLogin, { email: '', senha: '' });
  useTitulo('Entrar');

  if (usuario) return <Navigate to={destinoAposEntrar(usuario, pedido)} replace />;

  return (
    <div className="tela-login">
      <form
        className="cartao tela-login__cartao"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          form.enviar(async ({ email, senha }) => {
            const quem = await entrar(email, senha);
            navegar(destinoAposEntrar(quem, pedido), { replace: true });
          });
        }}
      >
        <h1>
          <span aria-hidden="true">🧵</span> {NOME_ATELIE}
        </h1>
        <p className="texto-suave">
          Entre para fazer e acompanhar seus pedidos. A equipe do ateliê entra por aqui também.
        </p>
        <Alerta>{form.erros.geral}</Alerta>
        <Campo rotulo="E-mail" erro={form.erros.email}>
          <input
            type="email"
            autoComplete="username"
            value={form.valores.email}
            onChange={(e) => form.alterar('email', e.target.value)}
          />
        </Campo>
        <Campo rotulo="Senha" erro={form.erros.senha}>
          <input
            type="password"
            autoComplete="current-password"
            value={form.valores.senha}
            onChange={(e) => form.alterar('senha', e.target.value)}
          />
        </Campo>
        <button type="submit" className="botao" disabled={form.enviando}>
          {form.enviando ? 'Entrando...' : 'Entrar'}
        </button>
        <p className="tela-login__rodape">
          Ainda não tem conta?{' '}
          <Link to="/cadastro" state={{ de: pedido }}>
            Criar minha conta
          </Link>
        </p>
        <Link to="/" className="link-suave">
          ← Voltar para a vitrine
        </Link>
      </form>
    </div>
  );
}
