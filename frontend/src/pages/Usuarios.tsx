import { useState } from 'react';
import { api } from '../api/client';
import type { Perfil, Usuario } from '../api/tipos';
import {
  Alerta,
  CabecalhoPagina,
  Campo,
  CampoBusca,
  EsqueletoLista,
  Modal,
  Paginacao,
} from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useConfirmacao } from '../hooks/useConfirmacao';
import { useFormulario } from '../hooks/useFormulario';
import { useListaPaginada } from '../hooks/useListaPaginada';
import { esquemaEditarUsuario, esquemaRedefinirSenha, esquemaUsuario } from '../utils/esquemas';
import { PERFIS } from '../utils/formatar';

/** Gestão de usuários (somente a Chefe): criar, desativar e excluir acessos. */
export function Usuarios() {
  const { usuario: eu, atualizarDados } = useAuth();
  const [perfil, setPerfil] = useState<Perfil | ''>('');
  const lista = useListaPaginada<Usuario>('/usuarios', { perfil: perfil || undefined });
  const [criando, setCriando] = useState(false);
  const [redefinindo, setRedefinindo] = useState<Usuario | null>(null);
  const [editando, setEditando] = useState<Usuario | null>(null);
  const { confirmar, dialogo } = useConfirmacao();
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

  async function alternarAtivo(u: Usuario) {
    if (u.ativo) {
      const ok = await confirmar({
        titulo: 'Desativar usuário',
        mensagem: `${u.nome} não vai mais conseguir entrar no sistema. Você pode reativar depois.`,
        textoConfirmar: 'Desativar',
        perigo: true,
      });
      if (!ok) return;
    }
    executar(
      () => api.put(`/usuarios/${u.id}`, { ativo: !u.ativo }),
      u.ativo ? `${u.nome} não consegue mais entrar.` : `${u.nome} foi reativado.`,
    );
  }

  /** Exclui a conta. Se a pessoa registrou movimentações, o nome continua no histórico. */
  async function excluir(u: Usuario) {
    const ok = await confirmar({
      titulo: 'Excluir usuário',
      mensagem: (
        <>
          Excluir a conta de <strong>{u.nome}</strong>? A pessoa perde o acesso e sai desta lista.
          Se ela já registrou entradas ou saídas de estoque, o nome dela continua no histórico.{' '}
          <strong>Não dá para desfazer.</strong>
        </>
      ),
      textoConfirmar: 'Excluir',
      perigo: true,
    });
    if (!ok) return;
    try {
      const r = await api.delete<{ modo: 'apagada' | 'arquivada'; movimentacoes: number }>(
        `/usuarios/${u.id}`,
      );
      setMensagem({
        tipo: 'sucesso',
        texto:
          r.modo === 'apagada'
            ? `A conta de ${u.nome} foi excluída.`
            : `A conta de ${u.nome} foi excluída. As ${r.movimentacoes} movimentações que ela registrou continuam no histórico do estoque.`,
      });
      lista.recarregar();
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: (e as Error).message });
    }
  }

  return (
    <>
      <CabecalhoPagina titulo="Usuários">
        <button type="button" className="botao" onClick={() => setCriando(true)}>
          + Novo usuário
        </button>
      </CabecalhoPagina>
      <p className="texto-suave">
        <strong>Chefe</strong>: acesso total, inclusive relatórios, ajustes de estoque e usuários.{' '}
        <strong>Operador(a)</strong>: consulta, registra entradas, saídas, produção e atualiza
        encomendas. <strong>Cliente</strong>: conta criada na vitrine; só faz e acompanha os
        próprios pedidos e não entra na área interna.
      </p>
      <div className="filtros">
        <CampoBusca
          valor={lista.busca}
          aoMudar={lista.setBusca}
          placeholder="Buscar por nome ou e-mail"
        />
        <select
          value={perfil}
          onChange={(e) => setPerfil(e.target.value as Perfil | '')}
          aria-label="Perfil"
        >
          <option value="">Todos os perfis</option>
          {(Object.keys(PERFIS) as Perfil[]).map((p) => (
            <option key={p} value={p}>
              {PERFIS[p]}
            </option>
          ))}
        </select>
      </div>
      {mensagem && <Alerta tipo={mensagem.tipo}>{mensagem.texto}</Alerta>}
      <Alerta>{lista.erro}</Alerta>
      {lista.carregando && lista.itens.length === 0 && <EsqueletoLista />}
      <table
        className="tabela"
        aria-busy={lista.carregando}
        hidden={lista.carregando && lista.itens.length === 0}
      >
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
              <td data-rotulo="E-mail">
                {u.email}
                {u.telefone && <div className="texto-suave">{u.telefone}</div>}
              </td>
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
                  onClick={() => setEditando(u)}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="botao botao--secundario botao--pequeno"
                  onClick={() => setRedefinindo(u)}
                >
                  Redefinir senha
                </button>
                {u.id !== eu?.id && (
                  <>
                    <button
                      type="button"
                      className="botao botao--secundario botao--pequeno"
                      onClick={() => alternarAtivo(u)}
                    >
                      {u.ativo ? 'Desativar' : 'Reativar'}
                    </button>
                    <button
                      type="button"
                      className="botao botao--perigo botao--pequeno"
                      onClick={() => excluir(u)}
                    >
                      Excluir
                    </button>
                  </>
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
      {redefinindo && (
        <FormRedefinirSenha
          usuario={redefinindo}
          aoFechar={() => setRedefinindo(null)}
          aoSalvar={() => {
            setMensagem({
              tipo: 'sucesso',
              texto: `Senha de ${redefinindo.nome} redefinida. Peça para trocá-la no primeiro acesso.`,
            });
            setRedefinindo(null);
          }}
        />
      )}
      {editando && (
        <FormEditarUsuario
          usuario={editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={(atualizado) => {
            if (atualizado.id === eu?.id) atualizarDados(atualizado);
            setMensagem({ tipo: 'sucesso', texto: `Dados de ${atualizado.nome} atualizados.` });
            setEditando(null);
            lista.recarregar();
          }}
        />
      )}
      {dialogo}
    </>
  );
}

/** A Chefe corrige nome, e-mail (usado para entrar) e telefone de uma conta. */
function FormEditarUsuario({
  usuario,
  aoFechar,
  aoSalvar,
}: {
  usuario: Usuario;
  aoFechar: () => void;
  aoSalvar: (atualizado: Usuario) => void;
}) {
  const form = useFormulario(esquemaEditarUsuario, {
    nome: usuario.nome,
    email: usuario.email,
    telefone: usuario.telefone ?? '',
  });
  const { valores, erros, alterar } = form;
  return (
    <Modal titulo={`Editar ${usuario.nome}`} aoFechar={aoFechar}>
      <form
        noValidate
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          form.enviar(async (dados) => {
            aoSalvar(await api.put<Usuario>(`/usuarios/${usuario.id}`, dados));
          });
        }}
      >
        <Alerta>{erros.geral}</Alerta>
        <Campo rotulo="Nome" erro={erros.nome} obrigatorio>
          <input value={valores.nome} onChange={(e) => alterar('nome', e.target.value)} />
        </Campo>
        <Campo
          rotulo="E-mail (usado para entrar)"
          erro={erros.email}
          dica="Se mudar, a pessoa passa a entrar com o e-mail novo."
          obrigatorio
        >
          <input
            type="email"
            value={valores.email}
            onChange={(e) => alterar('email', e.target.value)}
          />
        </Campo>
        <Campo rotulo="Telefone" erro={erros.telefone}>
          <input
            type="tel"
            placeholder="(62) 99999-0000"
            value={valores.telefone}
            onChange={(e) => alterar('telefone', e.target.value)}
          />
        </Campo>
        <div className="botoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao" disabled={form.enviando}>
            {form.enviando ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function FormRedefinirSenha({
  usuario,
  aoFechar,
  aoSalvar,
}: {
  usuario: Usuario;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const form = useFormulario(esquemaRedefinirSenha, { novaSenha: '', confirmacao: '' });
  const { valores, erros, alterar } = form;
  return (
    <Modal titulo={`Redefinir senha de ${usuario.nome}`} aoFechar={aoFechar}>
      <form
        noValidate
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          form.enviar(async (dados) => {
            await api.patch(`/usuarios/${usuario.id}/senha`, { novaSenha: dados.novaSenha });
            aoSalvar();
          });
        }}
      >
        <Alerta>{erros.geral}</Alerta>
        <Campo
          rotulo="Nova senha provisória"
          erro={erros.novaSenha}
          dica="Mínimo de 8 caracteres. Passe pessoalmente para a pessoa."
          obrigatorio
        >
          <input
            type="password"
            autoComplete="new-password"
            value={valores.novaSenha}
            onChange={(e) => alterar('novaSenha', e.target.value)}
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
        <div className="botoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao" disabled={form.enviando}>
            {form.enviando ? 'Salvando...' : 'Redefinir senha'}
          </button>
        </div>
      </form>
    </Modal>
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
