import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import type { ConsultaEncomenda, Pagina, ProdutoPublico } from '../../api/tipos';
import { Alerta, Campo, CampoBusca, Carregando, Paginacao, StatusBadge } from '../../components/ui';
import { useDebounce } from '../../hooks/useDebounce';
import { useFormulario } from '../../hooks/useFormulario';
import { useRecurso } from '../../hooks/useRecurso';
import { CONTATO_ATELIE, NOME_ATELIE } from '../../utils/config';
import { esquemaConsultaEncomenda, esquemaEncomenda } from '../../utils/esquemas';
import { formatarData, formatarMoeda } from '../../utils/formatar';

const VAZIO = { nomeCliente: '', telefone: '', descricao: '', produtoId: '', consentimento: false };
const POR_PAGINA = 6;

const textoPreco = (p: ProdutoPublico) =>
  p.preco !== null ? `a partir de ${formatarMoeda(p.preco)}` : 'sob orçamento';

/** Página pública (sem login): catálogo, formulário de pedido e acompanhamento do pedido. */
export function PaginaPublica() {
  const [pagina, setPagina] = useState(1);
  const [busca, setBusca] = useState('');
  const buscaAtrasada = useDebounce(busca);
  const catalogo = useRecurso<Pagina<ProdutoPublico>>('/publico/produtos', {
    pagina,
    porPagina: POR_PAGINA,
    busca: buscaAtrasada,
  });
  // todos os modelos do catálogo, para a lista de opções do formulário
  const modelos = useRecurso<Pagina<ProdutoPublico>>('/publico/produtos', {
    pagina: 1,
    porPagina: 100,
  });

  const [protocolo, setProtocolo] = useState<number | null>(null);
  const form = useFormulario(esquemaEncomenda, VAZIO);
  const { valores, erros, alterar } = form;
  const modeloEscolhido = modelos.dados?.itens.find((p) => String(p.id) === valores.produtoId);

  function escolher(produto: ProdutoPublico) {
    alterar('produtoId', String(produto.id));
    document.getElementById('encomenda')?.scrollIntoView({ behavior: 'smooth' });
  }

  function recarregar() {
    catalogo.recarregar();
    modelos.recarregar();
  }

  return (
    <>
      <section className="publico__hero">
        <h1>Roupas sob medida, ajustes e consertos</h1>
        <p>
          Peças feitas com carinho pelo {NOME_ATELIE}. Escolha um modelo ou descreva o que você
          precisa e entraremos em contato.
        </p>
        <div className="publico__hero-acoes">
          <a href="#encomenda" className="botao">
            Fazer um pedido
          </a>
          <a href="#acompanhar" className="botao botao--secundario">
            Acompanhar meu pedido
          </a>
        </div>
      </section>

      <section className="passos" aria-label="Como funciona">
        <div>
          <strong>1. Escolha</strong>
          <span>um modelo do catálogo ou descreva a sua ideia.</span>
        </div>
        <div>
          <strong>2. Envie o pedido</strong>
          <span>com seu nome e telefone. Você recebe um número de pedido.</span>
        </div>
        <div>
          <strong>3. Combinamos</strong>
          <span>medidas, prazo e valor pelo telefone ou WhatsApp.</span>
        </div>
        <div>
          <strong>4. Acompanhe</strong>
          <span>a situação do pedido aqui mesmo, pelo número e telefone.</span>
        </div>
      </section>

      <section>
        <div className="catalogo__topo">
          <h2>Nossos trabalhos</h2>
          <CampoBusca
            valor={busca}
            aoMudar={(v) => {
              setBusca(v);
              setPagina(1);
            }}
            placeholder="Buscar no catálogo (ex.: calça, zíper)"
          />
        </div>
        {catalogo.carregando && !catalogo.dados && <Carregando />}
        {catalogo.erro && (
          <Alerta>
            {catalogo.erro}{' '}
            <button type="button" className="link-botao" onClick={recarregar}>
              Tentar de novo
            </button>
          </Alerta>
        )}
        {catalogo.dados?.itens.length === 0 && (
          <p className="vazio">
            Nada encontrado para “{buscaAtrasada}”. Descreva o que você precisa no formulário
            abaixo.
          </p>
        )}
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
            <strong>Pedido nº {protocolo} recebido!</strong> Vamos entrar em contato pelo telefone
            informado. Anote o número do pedido: com ele e o seu telefone você acompanha a situação
            em <a href="#acompanhar">Acompanhar meu pedido</a>.{' '}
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
            <Campo
              rotulo="Modelo ou serviço"
              erro={erros.produtoId}
              dica={
                modeloEscolhido
                  ? `${modeloEscolhido.nome}: ${textoPreco(modeloEscolhido)}.`
                  : modelos.carregando
                    ? 'Carregando os modelos...'
                    : 'Escolha um modelo do catálogo ou deixe "Outro" e descreva abaixo.'
              }
            >
              <select
                value={valores.produtoId}
                onChange={(e) => alterar('produtoId', e.target.value)}
              >
                <option value="">Outro / ainda não sei (descrevo abaixo)</option>
                {modelos.dados?.itens.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} — {textoPreco(p)}
                  </option>
                ))}
              </select>
            </Campo>
            {modelos.erro && (
              <small className="campo__erro">
                Não foi possível carregar a lista de modelos.{' '}
                <button type="button" className="link-botao" onClick={recarregar}>
                  Tentar de novo
                </button>
              </small>
            )}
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

      <AcompanharPedido />

      {CONTATO_ATELIE && (
        <section className="cartao contato">
          <h2>Fale com a gente</h2>
          <p>
            Dúvidas sobre medidas, prazos ou valores? Entre em contato:{' '}
            <strong>{CONTATO_ATELIE}</strong>
          </p>
        </section>
      )}
    </>
  );
}

/** Cliente consulta a situação do pedido com o número e o telefone (sem login). */
function AcompanharPedido() {
  const form = useFormulario(esquemaConsultaEncomenda, { id: '', telefone: '' });
  const { valores, erros, alterar } = form;
  const [resultado, setResultado] = useState<ConsultaEncomenda | null>(null);

  return (
    <section id="acompanhar" className="cartao encomenda">
      <h2>Acompanhar meu pedido</h2>
      <p className="texto-suave">
        Informe o número que apareceu quando você enviou o pedido e o mesmo telefone usado nele.
      </p>
      <form
        noValidate
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          setResultado(null);
          form.enviar(async (dados) => {
            setResultado(await api.post<ConsultaEncomenda>('/publico/encomendas/consulta', dados));
          });
        }}
      >
        <Alerta>
          {erros.geral &&
            (erros.geral.includes('não encontrad')
              ? 'Não encontramos um pedido com esse número e telefone. Confira os dados.'
              : erros.geral)}
        </Alerta>
        <div className="grade-2">
          <Campo rotulo="Número do pedido" erro={erros.id} obrigatorio>
            <input
              inputMode="numeric"
              placeholder="Ex.: 12"
              value={valores.id}
              onChange={(e) => alterar('id', e.target.value)}
            />
          </Campo>
          <Campo rotulo="Telefone usado no pedido" erro={erros.telefone} obrigatorio>
            <input
              type="tel"
              autoComplete="tel"
              placeholder="(62) 99999-0000"
              value={valores.telefone}
              onChange={(e) => alterar('telefone', e.target.value)}
            />
          </Campo>
        </div>
        <button type="submit" className="botao botao--secundario" disabled={form.enviando}>
          {form.enviando ? 'Consultando...' : 'Consultar'}
        </button>
      </form>
      {resultado && (
        <div className="resultado-consulta" role="status">
          <p>
            Pedido <strong>nº {resultado.id}</strong>
            {resultado.produto && <> · {resultado.produto}</>} · feito em{' '}
            {formatarData(resultado.criadoEm, false)}
          </p>
          <p>
            Situação: <StatusBadge status={resultado.status} />
          </p>
          <p className="texto-suave">{DESCRICAO_STATUS[resultado.status]}</p>
        </div>
      )}
    </section>
  );
}

const DESCRICAO_STATUS: Record<ConsultaEncomenda['status'], string> = {
  RECEBIDA: 'Recebemos seu pedido e vamos entrar em contato para combinar os detalhes.',
  EM_PRODUCAO: 'Sua peça está sendo feita.',
  PRONTA: 'Sua peça está pronta! Combine a retirada ou entrega com a gente.',
  ENTREGUE: 'Pedido entregue. Obrigado pela preferência!',
  CANCELADA: 'Este pedido foi cancelado. Em caso de dúvida, fale com a gente.',
};
