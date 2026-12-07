import { useState } from 'react';
import { api } from '../api/client';
import { Alerta, CabecalhoPagina, Campo } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useFormulario } from '../hooks/useFormulario';
import { esquemaAlterarSenha } from '../utils/esquemas';
import { PERFIS } from '../utils/formatar';

export function MinhaConta() {
  const { usuario } = useAuth();
  const [sucesso, setSucesso] = useState(false);
  const form = useFormulario(esquemaAlterarSenha, {
    senhaAtual: '',
    novaSenha: '',
    confirmacao: '',
  });
  const { valores, erros, alterar } = form;

  return (
    <>
      <CabecalhoPagina titulo="Minha conta" />
      <div className="grade-2">
        <section className="cartao">
          <dl className="detalhes">
            <dt>Nome</dt>
            <dd>{usuario?.nome}</dd>
            <dt>E-mail</dt>
            <dd>{usuario?.email}</dd>
            {usuario?.telefone && (
              <>
                <dt>Telefone</dt>
                <dd>{usuario.telefone}</dd>
              </>
            )}
            <dt>Perfil</dt>
            <dd>{usuario && PERFIS[usuario.perfil]}</dd>
          </dl>
        </section>
        <section className="cartao">
          <h2>Trocar senha</h2>
          <p className="texto-suave">Se você recebeu uma senha provisória, troque-a agora.</p>
          <form
            noValidate
            className="formulario"
            onSubmit={(e) => {
              e.preventDefault();
              setSucesso(false);
              form.enviar(async ({ senhaAtual, novaSenha }) => {
                await api.patch('/auth/senha', { senhaAtual, novaSenha });
                form.redefinir();
                setSucesso(true);
              });
            }}
          >
            {sucesso && <Alerta tipo="sucesso">Senha alterada com sucesso!</Alerta>}
            <Alerta>{erros.geral}</Alerta>
            <Campo rotulo="Senha atual" erro={erros.senhaAtual}>
              <input
                type="password"
                autoComplete="current-password"
                value={valores.senhaAtual}
                onChange={(e) => alterar('senhaAtual', e.target.value)}
              />
            </Campo>
            <Campo rotulo="Nova senha" erro={erros.novaSenha} dica="Mínimo de 8 caracteres.">
              <input
                type="password"
                autoComplete="new-password"
                value={valores.novaSenha}
                onChange={(e) => alterar('novaSenha', e.target.value)}
              />
            </Campo>
            <Campo rotulo="Repita a nova senha" erro={erros.confirmacao}>
              <input
                type="password"
                autoComplete="new-password"
                value={valores.confirmacao}
                onChange={(e) => alterar('confirmacao', e.target.value)}
              />
            </Campo>
            <button type="submit" className="botao" disabled={form.enviando}>
              Salvar nova senha
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
