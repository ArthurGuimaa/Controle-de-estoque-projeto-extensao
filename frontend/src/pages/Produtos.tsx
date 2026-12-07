import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Movimentacao, Produto } from '../api/tipos';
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
import { useListaPaginada } from '../hooks/useListaPaginada';
import { formatarMoeda, formatarQuantidade } from '../utils/formatar';
import { useConfirmacao } from '../hooks/useConfirmacao';

export function Produtos() {
  const { confirmar, dialogo } = useConfirmacao();
  const { temPerfil } = useAuth();
  const ehAdmin = temPerfil('ADMIN');
  const lista = useListaPaginada<Produto>('/produtos');
  const [producao, setProducao] = useState<Produto | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function excluir(p: Produto) {
    const ok = await confirmar({
      titulo: 'Excluir produto',
      mensagem: `Excluir o produto "${p.nome}"?`,
      textoConfirmar: 'Excluir',
      perigo: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/produtos/${p.id}`);
      lista.recarregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <>
      <CabecalhoPagina titulo="Produtos e serviços">
        {ehAdmin && (
          <Link to="/produtos/novo" className="botao">
            + Novo produto
          </Link>
        )}
      </CabecalhoPagina>
      <p className="texto-suave">
        Cada produto tem uma <strong>ficha técnica</strong> com os materiais usados em uma peça. Ao
        registrar a produção, o sistema dá baixa em todos esses materiais de uma vez.
      </p>
      <div className="filtros">
        <CampoBusca valor={lista.busca} aoMudar={lista.setBusca} placeholder="Buscar produto" />
      </div>
      <Alerta tipo="sucesso">{mensagem}</Alerta>
      <Alerta>{lista.erro ?? erro}</Alerta>
      {lista.carregando && lista.itens.length === 0 && <EsqueletoLista linhas={3} />}

      <div className="grade-cartoes" aria-busy={lista.carregando}>
        {lista.itens.map((p) => (
          <article key={p.id} className="cartao produto">
            <header>
              <h2>{p.nome}</h2>
              <span className="texto-suave">
                {p.preco !== null ? formatarMoeda(p.preco) : 'Sob orçamento'} ·{' '}
                {p.visivelPublico ? '🌐 na página pública' : '🔒 interno'}
              </span>
            </header>
            {p.descricao && <p>{p.descricao}</p>}
            <h3>Ficha técnica (por peça)</h3>
            {p.materiais.length === 0 ? (
              <p className="texto-suave">Sem materiais cadastrados.</p>
            ) : (
              <ul className="lista-simples">
                {p.materiais.map((item) => (
                  <li key={item.materialId}>
                    <Link to={`/materiais/${item.materialId}`}>{item.nome}</Link>
                    <span>{formatarQuantidade(item.quantidade, item.unidade)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="botoes">
              {p.materiais.length > 0 && (
                <button
                  type="button"
                  className="botao botao--secundario botao--pequeno"
                  onClick={() => setProducao(p)}
                >
                  Registrar produção
                </button>
              )}
              {ehAdmin && (
                <>
                  <Link
                    to={`/produtos/${p.id}/editar`}
                    className="botao botao--secundario botao--pequeno"
                  >
                    Editar
                  </Link>
                  <button
                    type="button"
                    className="botao botao--perigo botao--pequeno"
                    onClick={() => excluir(p)}
                  >
                    Excluir
                  </button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
      {!lista.carregando && lista.itens.length === 0 && (
        <p className="vazio">Nenhum produto encontrado.</p>
      )}
      <Paginacao
        pagina={lista.pagina}
        totalPaginas={lista.totalPaginas}
        total={lista.total}
        aoMudar={lista.setPagina}
      />

      {producao && (
        <ModalProducao
          produto={producao}
          aoFechar={() => setProducao(null)}
          aoConcluir={(movs) => {
            setProducao(null);
            setErro(null);
            setMensagem(`Produção registrada: baixa em ${movs.length} material(is).`);
          }}
        />
      )}
      {dialogo}
    </>
  );
}

function ModalProducao({
  produto,
  aoFechar,
  aoConcluir,
}: {
  produto: Produto;
  aoFechar: () => void;
  aoConcluir: (movs: Movimentacao[]) => void;
}) {
  const [pecas, setPecas] = useState('1');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const quantidade = Number(pecas);
  const valido = Number.isInteger(quantidade) && quantidade > 0;

  async function confirmar() {
    if (!valido) {
      setErro('Informe um número inteiro de peças maior que zero.');
      return;
    }
    setEnviando(true);
    try {
      aoConcluir(
        await api.post<Movimentacao[]>(`/produtos/${produto.id}/producao`, {
          quantidadePecas: quantidade,
        }),
      );
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={`Produção: ${produto.nome}`} aoFechar={aoFechar}>
      <Alerta>{erro}</Alerta>
      <Campo rotulo="Quantas peças foram feitas?">
        <input
          type="number"
          min={1}
          step={1}
          value={pecas}
          onChange={(e) => setPecas(e.target.value)}
        />
      </Campo>
      <p>Será dada baixa em:</p>
      <ul className="lista-simples">
        {produto.materiais.map((item) => (
          <li key={item.materialId}>
            {item.nome}
            <strong>
              {valido ? formatarQuantidade(item.quantidade * quantidade, item.unidade) : '—'}
            </strong>
          </li>
        ))}
      </ul>
      <div className="botoes">
        <button type="button" className="botao botao--secundario" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="botao" disabled={enviando} onClick={confirmar}>
          {enviando ? 'Registrando...' : 'Confirmar baixa'}
        </button>
      </div>
    </Modal>
  );
}
