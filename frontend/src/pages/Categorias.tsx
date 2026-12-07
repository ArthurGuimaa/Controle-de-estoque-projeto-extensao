import { useState } from 'react';
import { api } from '../api/client';
import type { Categoria } from '../api/tipos';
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
import { esquemaCategoria } from '../utils/esquemas';
import { useConfirmacao } from '../hooks/useConfirmacao';

export function Categorias() {
  const { confirmar, dialogo } = useConfirmacao();
  const ehAdmin = useAuth().temPerfil('ADMIN');
  const lista = useListaPaginada<Categoria>('/categorias');
  const [editando, setEditando] = useState<Categoria | 'nova' | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function excluir(c: Categoria) {
    const ok = await confirmar({
      titulo: 'Excluir categoria',
      mensagem: `Excluir a categoria "${c.nome}"?`,
      textoConfirmar: 'Excluir',
      perigo: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/categorias/${c.id}`);
      setErro(null);
      lista.recarregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <>
      <CabecalhoPagina titulo="Categorias">
        {ehAdmin && (
          <button type="button" className="botao" onClick={() => setEditando('nova')}>
            + Nova categoria
          </button>
        )}
      </CabecalhoPagina>
      <div className="filtros">
        <CampoBusca valor={lista.busca} aoMudar={lista.setBusca} placeholder="Buscar categoria" />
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
            <th>Descrição</th>
            <th>Materiais</th>
            {ehAdmin && <th aria-label="Ações" />}
          </tr>
        </thead>
        <tbody>
          {lista.itens.map((c) => (
            <tr key={c.id}>
              <td data-rotulo="Nome">
                <strong>{c.nome}</strong>
              </td>
              <td data-rotulo="Descrição">{c.descricao ?? '—'}</td>
              <td data-rotulo="Materiais">{c.totalMateriais}</td>
              {ehAdmin && (
                <td className="acoes">
                  <button
                    type="button"
                    className="botao botao--secundario botao--pequeno"
                    onClick={() => setEditando(c)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="botao botao--perigo botao--pequeno"
                    onClick={() => excluir(c)}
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
        <p className="vazio">Nenhuma categoria encontrada.</p>
      )}
      <Paginacao
        pagina={lista.pagina}
        totalPaginas={lista.totalPaginas}
        total={lista.total}
        aoMudar={lista.setPagina}
      />
      {editando && (
        <FormCategoria
          categoria={editando === 'nova' ? null : editando}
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

function FormCategoria({
  categoria,
  aoFechar,
  aoSalvar,
}: {
  categoria: Categoria | null;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const form = useFormulario(esquemaCategoria, {
    nome: categoria?.nome ?? '',
    descricao: categoria?.descricao ?? '',
  });
  return (
    <Modal titulo={categoria ? 'Editar categoria' : 'Nova categoria'} aoFechar={aoFechar}>
      <form
        noValidate
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          form.enviar(async (dados) => {
            if (categoria) await api.put(`/categorias/${categoria.id}`, dados);
            else await api.post('/categorias', dados);
            aoSalvar();
          });
        }}
      >
        <Alerta>{form.erros.geral}</Alerta>
        <Campo rotulo="Nome" erro={form.erros.nome} obrigatorio>
          <input value={form.valores.nome} onChange={(e) => form.alterar('nome', e.target.value)} />
        </Campo>
        <Campo rotulo="Descrição" erro={form.erros.descricao}>
          <input
            value={form.valores.descricao}
            onChange={(e) => form.alterar('descricao', e.target.value)}
          />
        </Campo>
        <button type="submit" className="botao" disabled={form.enviando}>
          Salvar
        </button>
      </form>
    </Modal>
  );
}
