import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import type { Pagina, ProdutoPublico } from '../../api/tipos';
import { Alerta, Campo, Carregando, Paginacao } from '../../components/ui';
import { useFormulario } from '../../hooks/useFormulario';
import { useRecurso } from '../../hooks/useRecurso';
import { NOME_ATELIE } from '../../utils/config';
import { esquemaEncomenda } from '../../utils/esquemas';
import { formatarMoeda } from '../../utils/formatar';

const VAZIO = { nomeCliente: '', telefone: '', descricao: '', produtoId: '', consentimento: false };

/** Página pública (sem login): catálogo de peças/serviços e formulário de encomenda. */
export function PaginaPublica() {
  const [pagina, setPagina] = useState(1);
  const catalogo = useRecurso<Pagina<ProdutoPublico>>('/publico/produtos', {
    pagina,
    porPagina: 6,
  });
  const [protocolo, setProtocolo] = useState<number | null>(null);
  const form = useFormulario(esquemaEncomenda, VAZIO);
  const { valores, erros, alterar } = form;

  function escolher(produto: ProdutoPublico) {
    alterar('produtoId', String(produto.id));
    document.getElementById('encomenda')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <>
      <section className="publico__hero">
        <h1>Roupas sob medida, ajustes e consertos</h1>
        <p>
          Peças feitas com carinho pelo {NOME_ATELIE}. Escolha um modelo ou descreva o que você
          precisa e entraremos em contato.
        </p>
        <a href="#encomenda" className="botao">
          Fazer um pedido
        </a>
      </section>

      <section>
        <h2>Nossos trabalhos</h2>
        {catalogo.carregando && <Carregando />}
        <Alerta>{catalogo.erro}</Alerta>
        <div className="grade-cartoes">
          {catalogo.dados?.itens.map((p) => (
            <article key={p.id} className="cartao produto-publico">
              {p.imagemUrl && <img src={p.imagemUrl} alt={p.nome} loading="lazy" />}
              <h3>{p.nome}</h3>
              {p.descricao && <p>{p.descricao}</p>}
              <p className="preco">
                {p.preco !== null ? `A partir de ${formatarMoeda(p.preco)}` : 'Sob orçamento'}
              </p>
              <button type="button" className="botao botao--secundario" onClick={() => escolher(p)}>
                Quero este
              </button>
            </article>
          ))}
        </div>
        {catalogo.dados && catalogo.dados.totalPaginas > 1 && (
          <Paginacao
            pagina={pagina}
            totalPaginas={catalogo.dados.totalPaginas}
            total={catalogo.dados.total}
            aoMudar={setPagina}
          />
        )}
      </section>

      <section id="encomenda" className="cartao encomenda">
        <h2>Faça seu pedido</h2>
        {protocolo ? (
          <Alerta tipo="sucesso">
            Pedido nº {protocolo} recebido! Vamos entrar em contato pelo telefone informado.{' '}
            <button type="button" className="link-botao" onClick={() => setProtocolo(null)}>
              Fazer outro pedido
            </button>
          </Alerta>
        ) : (
          <form
            noValidate
            className="formulario"
            onSubmit={(e) => {
              e.preventDefault();
              form.enviar(async (dados) => {
                const r = await api.post<{ id: number }>('/publico/encomendas', dados);
                form.redefinir();
                setProtocolo(r.id);
              });
            }}
          >
            <Alerta>{erros.geral}</Alerta>
            <div className="grade-2">
              <Campo rotulo="Seu nome" erro={erros.nomeCliente} obrigatorio>
                <input
                  autoComplete="name"
                  value={valores.nomeCliente}
                  onChange={(e) => alterar('nomeCliente', e.target.value)}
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
            <Campo rotulo="Modelo (opcional)" erro={erros.produtoId}>
              <select
                value={valores.produtoId}
                onChange={(e) => alterar('produtoId', e.target.value)}
              >
                <option value="">Outro / não sei ainda</option>
                {catalogo.dados?.itens.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo rotulo="O que você precisa?" erro={erros.descricao} obrigatorio>
              <textarea
                rows={4}
                placeholder="Ex.: vestido tamanho M para o dia 20, ou barra de 2 calças jeans."
                value={valores.descricao}
                onChange={(e) => alterar('descricao', e.target.value)}
              />
            </Campo>

            <div className="aviso-privacidade">
              <strong>Aviso de privacidade (LGPD)</strong>
              <p>
                Pedimos só seu <strong>nome</strong> e <strong>telefone</strong> para responder a
                este pedido. Eles não são compartilhados com ninguém e podem ser apagados quando
                você pedir.{' '}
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
                Li e concordo com o uso dos meus dados para atender este pedido.
              </label>
              {erros.consentimento && <small className="campo__erro">{erros.consentimento}</small>}
            </div>

            <button type="submit" className="botao" disabled={form.enviando}>
              {form.enviando ? 'Enviando...' : 'Enviar pedido'}
            </button>
          </form>
        )}
      </section>
    </>
  );
}
