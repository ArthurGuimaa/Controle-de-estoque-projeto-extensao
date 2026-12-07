import { useState } from 'react';
import { api } from '../api/client';
import type { Fornecedor } from '../api/tipos';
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
import { useFormulario } from '../hooks/useFormulario';
import { useListaPaginada } from '../hooks/useListaPaginada';
import { esquemaFornecedor } from '../utils/esquemas';
import { useConfirmacao } from '../hooks/useConfirmacao';

export function Fornecedores() {
  const { confirmar, dialogo } = useConfirmacao();
  const ehAdmin = useAuth().temPerfil('ADMIN');
  const lista = useListaPaginada<Fornecedor>('/fornecedores');
  const [editando, setEditando] = useState<Fornecedor | 'novo' | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function excluir(f: Fornecedor) {
    const ok = await confirmar({
      titulo: 'Excluir fornecedor',
      mensagem: `Excluir o fornecedor "${f.nome}"?`,
      textoConfirmar: 'Excluir',
      perigo: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/fornecedores/${f.id}`);
      lista.recarregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <>
      <CabecalhoPagina titulo="Fornecedores">
        {ehAdmin && (
          <button type="button" className="botao" onClick={() => setEditando('novo')}>
            + Novo fornecedor
          </button>
        )}
      </CabecalhoPagina>
      <div className="filtros">
        <CampoBusca valor={lista.busca} aoMudar={lista.setBusca} placeholder="Buscar fornecedor" />
      </div>
      <Alerta>{lista.erro ?? erro}</Alerta>
      {lista.carregando && lista.itens.length === 0 && <EsqueletoLista />}
      <table
        className="tabela"
        aria-busy={lista.carregando}
        hidden={lista.carregando && lista.itens.length === 0}
      >
        <thead>
          <tr>
            <th>Nome</th>
            <th>Telefone</th>
            <th>E-mail</th>
            <th>Observações</th>
            {ehAdmin && <th aria-label="Ações" />}
          </tr>
        </thead>
        <tbody>
          {lista.itens.map((f) => (
            <tr key={f.id}>
              <td data-rotulo="Nome">
                <strong>{f.nome}</strong>
              </td>
              <td data-rotulo="Telefone">{f.telefone ?? '—'}</td>
              <td data-rotulo="E-mail">{f.email ?? '—'}</td>
              <td data-rotulo="Observações">{f.observacoes ?? '—'}</td>
              {ehAdmin && (
                <td className="acoes">
                  <button
                    type="button"
                    className="botao botao--secundario botao--pequeno"
                    onClick={() => setEditando(f)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="botao botao--perigo botao--pequeno"
                    onClick={() => excluir(f)}
                  >
                    Excluir
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!lista.carregando && lista.itens.length === 0 && (
        <p className="vazio">Nenhum fornecedor encontrado.</p>
      )}
      <Paginacao
        pagina={lista.pagina}
        totalPaginas={lista.totalPaginas}
        total={lista.total}
        aoMudar={lista.setPagina}
      />
      {editando && (
        <FormFornecedor
          fornecedor={editando === 'novo' ? null : editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={() => {
            setEditando(null);
            lista.recarregar();
          }}
        />
      )}
      {dialogo}
    </>
  );
}

function FormFornecedor({
  fornecedor,
  aoFechar,
  aoSalvar,
}: {
  fornecedor: Fornecedor | null;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const form = useFormulario(esquemaFornecedor, {
    nome: fornecedor?.nome ?? '',
    telefone: fornecedor?.telefone ?? '',
    email: fornecedor?.email ?? '',
    observacoes: fornecedor?.observacoes ?? '',
  });
  const { valores, erros, alterar } = form;
  return (
    <Modal titulo={fornecedor ? 'Editar fornecedor' : 'Novo fornecedor'} aoFechar={aoFechar}>
      <form
        noValidate
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          form.enviar(async (dados) => {
            if (fornecedor) await api.put(`/fornecedores/${fornecedor.id}`, dados);
            else await api.post('/fornecedores', dados);
            aoSalvar();
          });
        }}
      >
        <Alerta>{erros.geral}</Alerta>
        <Campo rotulo="Nome" erro={erros.nome} obrigatorio>
          <input value={valores.nome} onChange={(e) => alterar('nome', e.target.value)} />
        </Campo>
        <Campo rotulo="Telefone" erro={erros.telefone}>
          <input
            type="tel"
            value={valores.telefone}
            onChange={(e) => alterar('telefone', e.target.value)}
          />
        </Campo>
        <Campo rotulo="E-mail" erro={erros.email}>
          <input
            type="email"
            value={valores.email}
            onChange={(e) => alterar('email', e.target.value)}
          />
        </Campo>
        <Campo rotulo="Observações" erro={erros.observacoes}>
          <textarea
            rows={2}
            value={valores.observacoes}
            onChange={(e) => alterar('observacoes', e.target.value)}
          />
        </Campo>
        <button type="submit" className="botao" disabled={form.enviando}>
          Salvar
        </button>
      </form>
    </Modal>
  );
}
