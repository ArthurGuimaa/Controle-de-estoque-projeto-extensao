import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alerta, Campo } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFormulario } from '../../hooks/useFormulario';
import { useTitulo } from '../../hooks/useTitulo';
import { esquemaCadastro } from '../../utils/esquemas';
import { destinoAposEntrar } from '../../utils/rotas';

const VAZIO = {
  nome: '',
  email: '',
  telefone: '',
  senha: '',
  confirmacao: '',
  consentimento: false,
};

/** O cliente cria a própria conta para fazer e acompanhar pedidos. */
export function Cadastro() {
  const { usuario, cadastrar } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const pedido = (local.state as { de?: string } | null)?.de ?? '/#encomenda';
  const form = useFormulario(esquemaCadastro, VAZIO);
  const { valores, erros, alterar } = form;
  useTitulo('Criar conta');

  if (usuario) return <Navigate to={destinoAposEntrar(usuario, pedido)} replace />;

  return (
    <section className="cartao texto-longo">
      <h1>Criar minha conta</h1>
      <p className="texto-suave">
        Com a conta você faz pedidos e acompanha a situação de cada um, sem precisar guardar o
        número do pedido.
      </p>
      <form
        noValidate
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          form.enviar(async ({ confirmacao: _confirmacao, ...dados }) => {
            const novo = await cadastrar(dados);
            navegar(destinoAposEntrar(novo, pedido), { replace: true });
          });
        }}
      >
        <Alerta>{erros.geral}</Alerta>
        <Campo rotulo="Seu nome" erro={erros.nome} obrigatorio>
          <input
            autoComplete="name"
            value={valores.nome}
            onChange={(e) => alterar('nome', e.target.value)}
          />
        </Campo>
        <div className="grade-2">
          <Campo rotulo="E-mail (usado para entrar)" erro={erros.email} obrigatorio>
            <input
              type="email"
              autoComplete="email"
              value={valores.email}
              onChange={(e) => alterar('email', e.target.value)}
            />
          </Campo>
          <Campo rotulo="Telefone / WhatsApp" erro={erros.telefone} obrigatorio>
            <input
              type="tel"
              autoComplete="tel"
              placeholder="(62) 99999-0000"
              value={valores.telefone}
              onChange={(e) => alterar('telefone', e.target.value)}
            />
          </Campo>
        </div>
        <div className="grade-2">
          <Campo rotulo="Senha" erro={erros.senha} dica="Mínimo de 8 caracteres." obrigatorio>
            <input
              type="password"
              autoComplete="new-password"
              value={valores.senha}
              onChange={(e) => alterar('senha', e.target.value)}
            />
          </Campo>
          <Campo rotulo="Repita a senha" erro={erros.confirmacao} obrigatorio>
            <input
              type="password"
              autoComplete="new-password"
              value={valores.confirmacao}
              onChange={(e) => alterar('confirmacao', e.target.value)}
            />
          </Campo>
        </div>

        <div className="aviso-privacidade">
          <strong>Aviso de privacidade (LGPD)</strong>
          <p>
            Usamos seu <strong>nome</strong>, <strong>e-mail</strong> e <strong>telefone</strong> só
            para atender os seus pedidos. Eles não são compartilhados com ninguém e podem ser
            apagados quando você pedir.{' '}
            <Link to="/privacidade" target="_blank">
              Leia o aviso completo
            </Link>
            .
          </p>
          <label className={`checkbox ${erros.consentimento ? 'campo--erro' : ''}`}>
            <input
              type="checkbox"
              checked={valores.consentimento}
              onChange={(e) => alterar('consentimento', e.target.checked)}
            />
            Li e concordo com o uso dos meus dados para atender meus pedidos.
          </label>
          {erros.consentimento && <small className="campo__erro">{erros.consentimento}</small>}
        </div>

        <button type="submit" className="botao" disabled={form.enviando}>
          {form.enviando ? 'Criando a conta...' : 'Criar conta'}
        </button>
        <p className="texto-suave">
          Já tem conta?{' '}
          <Link to="/login" state={{ de: pedido }}>
            Entrar
          </Link>
        </p>
      </form>
    </section>
  );
}
