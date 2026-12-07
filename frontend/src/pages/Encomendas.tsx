import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Encomenda, StatusEncomenda } from '../api/tipos';
import {
  Alerta,
  CabecalhoPagina,
  Campo,
  CampoBusca,
  EsqueletoLista,
  Modal,
  Paginacao,
  StatusBadge,
} from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useListaPaginada } from '../hooks/useListaPaginada';
import { PROXIMOS_STATUS, STATUS_ENCOMENDA, formatarData } from '../utils/formatar';
import { useConfirmacao } from '../hooks/useConfirmacao';

export function Encomendas() {
  const { confirmar, dialogo } = useConfirmacao();
  const { temPerfil } = useAuth();
  const [parametros, setParametros] = useSearchParams();
  const status = (parametros.get('status') ?? '') as StatusEncomenda | '';
  const lista = useListaPaginada<Encomenda>('/encomendas', { status: status || undefined });
  const [selecionada, setSelecionada] = useState<Encomenda | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function excluir(e: Encomenda) {
    const ok = await confirmar({
      titulo: 'Excluir encomenda',
      mensagem: `Excluir a encomenda de ${e.nomeCliente}? Os dados pessoais serão apagados.`,
      textoConfirmar: 'Excluir',
      perigo: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/encomendas/${e.id}`);
      lista.recarregar();
    } catch (err) {
      setErro((err as Error).message);
    }
  }

  return (
    <>
      <CabecalhoPagina titulo="Encomendas" />
      <p className="texto-suave">
        Pedidos feitos pela página pública do ateliê. Contém dados pessoais: use só para atender o
        cliente.
      </p>
      <div className="filtros">
        <CampoBusca
          valor={lista.busca}
          aoMudar={lista.setBusca}
          placeholder="Buscar por cliente ou descrição"
        />
        <select
          value={status}
          onChange={(e) => setParametros(e.target.value ? { status: e.target.value } : {})}
          aria-label="Situação"
        >
          <option value="">Todas as situações</option>
          {(Object.keys(STATUS_ENCOMENDA) as StatusEncomenda[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_ENCOMENDA[s]}
            </option>
          ))}
        </select>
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
            <th>Recebida em</th>
            <th>Cliente</th>
            <th>Pedido</th>
            <th>Situação</th>
            <th aria-label="Ações" />
          </tr>
        </thead>
        <tbody>
          {lista.itens.map((e) => (
            <tr key={e.id}>
              <td data-rotulo="Recebida em">{formatarData(e.criadoEm)}</td>
              <td data-rotulo="Cliente">
                <strong>{e.nomeCliente}</strong>
                <br />
                <a href={`tel:${e.telefone.replace(/[^0-9+]/g, '')}`}>{e.telefone}</a>
              </td>
              <td data-rotulo="Pedido">
                {e.produto && <strong>{e.produto.nome}: </strong>}
                {e.descricao}
                {e.observacaoInterna && (
                  <div className="texto-suave">
                    <span aria-hidden="true">📝</span> {e.observacaoInterna}
                  </div>
                )}
              </td>
              <td data-rotulo="Situação">
                <StatusBadge status={e.status} />
              </td>
              <td className="acoes">
                {PROXIMOS_STATUS[e.status].length > 0 && (
                  <button
                    type="button"
                    className="botao botao--secundario botao--pequeno"
                    onClick={() => setSelecionada(e)}
                  >
                    Atualizar
                  </button>
                )}
                {temPerfil('ADMIN') && (
                  <button
                    type="button"
                    className="botao botao--perigo botao--pequeno"
                    onClick={() => excluir(e)}
                  >
                    Excluir
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!lista.carregando && lista.itens.length === 0 && (
        <p className="vazio">Nenhuma encomenda encontrada.</p>
      )}
      <Paginacao
        pagina={lista.pagina}
        totalPaginas={lista.totalPaginas}
        total={lista.total}
        aoMudar={lista.setPagina}
      />

      {selecionada && (
        <ModalStatus
          encomenda={selecionada}
          aoFechar={() => setSelecionada(null)}
          aoSalvar={() => {
            setSelecionada(null);
            lista.recarregar();
          }}
        />
      )}
      {dialogo}
    </>
  );
}

function ModalStatus({
  encomenda,
  aoFechar,
  aoSalvar,
}: {
  encomenda: Encomenda;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const opcoes = PROXIMOS_STATUS[encomenda.status];
  const [status, setStatus] = useState<StatusEncomenda>(opcoes[0]);
  const [observacao, setObservacao] = useState(encomenda.observacaoInterna ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar() {
    // evita mandar o mesmo PATCH duas vezes num clique duplo
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      await api.patch(`/encomendas/${encomenda.id}/status`, {
        status,
        observacaoInterna: observacao,
      });
      aoSalvar();
    } catch (e) {
      setErro((e as Error).message);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={`Encomenda de ${encomenda.nomeCliente}`} aoFechar={aoFechar}>
      <Alerta>{erro}</Alerta>
      <p>
        Situação atual: <StatusBadge status={encomenda.status} />
      </p>
      <Campo rotulo="Nova situação">
        <select value={status} onChange={(e) => setStatus(e.target.value as StatusEncomenda)}>
          {opcoes.map((s) => (
            <option key={s} value={s}>
              {STATUS_ENCOMENDA[s]}
            </option>
          ))}
        </select>
      </Campo>
      <Campo rotulo="Observação interna (não aparece para o cliente)">
        <textarea
          rows={2}
          maxLength={500}
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
        />
      </Campo>
      <div className="botoes">
        <button type="button" className="botao botao--secundario" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="botao" onClick={salvar} disabled={enviando}>
          {enviando ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </Modal>
  );
}
