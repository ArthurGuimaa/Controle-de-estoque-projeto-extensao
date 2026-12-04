import { useState } from 'react';
import { api } from '../api/client';
import type { Perfil, Usuario } from '../api/tipos';
import {
  Alerta,
  CabecalhoPagina,
  Campo,
  CampoBusca,
  Carregando,
  Modal,
  Paginacao,
} from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useFormulario } from '../hooks/useFormulario';
import { useListaPaginada } from '../hooks/useListaPaginada';
import { esquemaUsuario } from '../utils/esquemas';
import { PERFIS } from '../utils/formatar';

/** Gestão de usuários (somente administrador). */
export function Usuarios() {
  const { usuario: eu } = useAuth();
  const lista = useListaPaginada<Usuario>('/usuarios');
  const [criando, setCriando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(
    null,
  );

  async function executar(acao: () => Promise<unknown>, sucesso: string) {
    try {
      await acao();
      setMensagem({ tipo: 'sucesso', texto: sucesso });
      lista.recarregar();
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: (e as Error).message });
    }
  }

  function redefinirSenha(u: Usuario) {
    const novaSenha = prompt(`Nova senha provisória para ${u.nome} (mínimo 8 caracteres):`);
    if (!novaSenha) return;
    executar(
      () => api.patch(`/usuarios/${u.id}/senha`, { novaSenha }),
      `Senha de ${u.nome} redefinida. Peça para trocá-la no primeiro acesso.`,
    );
  }

  return (
    <>
      <CabecalhoPagina titulo="Usuários">
        <button type="button" className="botao" onClick={() => setCriando(true)}>
          + Novo usuário
        </button>
      </CabecalhoPagina>
      <p className="texto-suave">
        <strong>Administrador(a)</strong>: acesso total, inclusive relatórios, ajustes de estoque e
        usuários. <strong>Operador(a)</strong>: consulta, registra entradas, saídas, produção e
        atualiza encomendas.
      </p>
      <div className="filtros">
        <CampoBusca
          valor={lista.busca}
          aoMudar={lista.setBusca}
          placeholder="Buscar por nome ou e-mail"
        />
      </div>
      {mensagem && <Alerta tipo={mensagem.tipo}>{mensagem.texto}</Alerta>}
      <Alerta>{lista.erro}</Alerta>
      {lista.carregando && <Carregando />}
      <table className="tabela">
        <thead>
          <tr>
            <th>Nome</th>
            <th>E-mail</th>
            <th>Perfil</th>
            <th>Situação</th>
            <th aria-label="Ações" />
          </tr>
        </thead>
        <tbody>
          {lista.itens.map((u) => (
            <tr key={u.id} className={u.ativo ? '' : 'linha--inativa'}>
              <td data-rotulo="Nome">
                {u.nome} {u.id === eu?.id && <small>(você)</small>}
              </td>
              <td data-rotulo="E-mail">{u.email}</td>
              <td data-rotulo="Perfil">
                <select
                  value={u.perfil}
                  disabled={u.id === eu?.id}
                  aria-label={`Perfil de ${u.nome}`}
                  onChange={(e) =>
                    executar(
                      () => api.put(`/usuarios/${u.id}`, { perfil: e.target.value as Perfil }),
                      'Perfil alterado.',
                    )
                  }
                >
                  {(Object.keys(PERFIS) as Perfil[]).map((p) => (
                    <option key={p} value={p}>
                      {PERFIS[p]}
                    </option>
                  ))}
                </select>
              </td>
              <td data-rotulo="Situação">{u.ativo ? 'Ativo' : 'Desativado'}</td>
              <td className="acoes">
                <button
                  type="button"
                  className="botao botao--secundario botao--pequeno"
                  onClick={() => redefinirSenha(u)}
                >
                  Redefinir senha
                </button>
                {u.id !== eu?.id && (
                  <button
                    type="button"
                    className={`botao botao--pequeno ${u.ativo ? 'botao--perigo' : ''}`}
                    onClick={() =>
                      executar(
                        () => api.put(`/usuarios/${u.id}`, { ativo: !u.ativo }),
                        u.ativo
                          ? `${u.nome} não consegue mais entrar.`
                          : `${u.nome} foi reativado.`,
                      )
                    }
                  >
                    {u.ativo ? 'Desativar' : 'Reativar'}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Paginacao
        pagina={lista.pagina}
        totalPaginas={lista.totalPaginas}
        total={lista.total}
        aoMudar={lista.setPagina}
      />
      {criando && (
        <FormUsuario
          aoFechar={() => setCriando(false)}
          aoSalvar={() => {
            setCriando(false);
            setMensagem({
              tipo: 'sucesso',
              texto: 'Usuário criado. Passe a senha provisória pessoalmente.',
            });
            lista.recarregar();
          }}
        />
      )}
    </>
  );
}

function FormUsuario({ aoFechar, aoSalvar }: { aoFechar: () => void; aoSalvar: () => void }) {
  const form = useFormulario(esquemaUsuario, {
    nome: '',
    email: '',
    senha: '',
    perfil: 'OPERADOR' as Perfil,
  });
  const { valores, erros, alterar } = form;
  return (
    <Modal titulo="Novo usuário" aoFechar={aoFechar}>
      <form
        noValidate
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          form.enviar(async (dados) => {
            await api.post('/usuarios', dados);
            aoSalvar();
          });
        }}
      >
        <Alerta>{erros.geral}</Alerta>
        <Campo rotulo="Nome" erro={erros.nome} obrigatorio>
          <input value={valores.nome} onChange={(e) => alterar('nome', e.target.value)} />
        </Campo>
        <Campo rotulo="E-mail (usado para entrar)" erro={erros.email} obrigatorio>
          <input
            type="email"
            value={valores.email}
            onChange={(e) => alterar('email', e.target.value)}
          />
        </Campo>
        <Campo
          rotulo="Senha provisória"
          erro={erros.senha}
          dica="Mínimo de 8 caracteres."
          obrigatorio
        >
          <input
            type="password"
            autoComplete="new-password"
            value={valores.senha}
            onChange={(e) => alterar('senha', e.target.value)}
          />
        </Campo>
        <Campo rotulo="Perfil" erro={erros.perfil}>
          <select
            value={valores.perfil}
            onChange={(e) => alterar('perfil', e.target.value as Perfil)}
          >
            {(Object.keys(PERFIS) as Perfil[]).map((p) => (
              <option key={p} value={p}>
                {PERFIS[p]}
              </option>
            ))}
          </select>
        </Campo>
        <button type="submit" className="botao" disabled={form.enviando}>
          Criar usuário
        </button>
      </form>
    </Modal>
  );
}
