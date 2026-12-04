import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alerta, Campo } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useFormulario } from '../hooks/useFormulario';
import { esquemaLogin } from '../utils/esquemas';

export function Login() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const destino = (local.state as { de?: string } | null)?.de ?? '/painel';
  const form = useFormulario(esquemaLogin, { email: '', senha: '' });

  if (usuario) return <Navigate to={destino} replace />;

  return (
    <div className="tela-login">
      <form
        className="cartao tela-login__cartao"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          form.enviar(async ({ email, senha }) => {
            await entrar(email, senha);
            navegar(destino, { replace: true });
          });
        }}
      >
        <h1>🧵 Ateliê · Estoque</h1>
        <p className="texto-suave">Entre para gerenciar materiais, produção e encomendas.</p>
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
        <Link to="/" className="link-suave">
          ← Voltar para a página do ateliê
        </Link>
      </form>
    </div>
  );
}
