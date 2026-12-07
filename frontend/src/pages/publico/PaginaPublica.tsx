import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../../api/client';
import type { EncomendaDoCliente, Pagina, ProdutoPublico } from '../../api/tipos';
import { Alerta, Campo, CampoBusca, Carregando, Paginacao } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { useFormulario } from '../../hooks/useFormulario';
import { useRecurso } from '../../hooks/useRecurso';
import { useTitulo } from '../../hooks/useTitulo';
import { CONTATO_ATELIE, NOME_ATELIE } from '../../utils/config';
import { esquemaEncomenda } from '../../utils/esquemas';
import { formatarMoeda } from '../../utils/formatar';

const VAZIO = { descricao: '', produtoId: '' };
const POR_PAGINA = 6;

const textoPreco = (p: ProdutoPublico) =>
  p.preco !== null ? `a partir de ${formatarMoeda(p.preco)}` : 'sob orçamento';

/**
 * Vitrine (aberta a todos): catálogo e "como funciona".
 * Fazer pedido e acompanhar pedidos exigem a conta de cliente.
 */
export function PaginaPublica() {
  useTitulo();
  const { usuario } = useAuth();
  const ehCliente = usuario?.perfil === 'CLIENTE';
  const { hash } = useLocation();

  // ao voltar do login/cadastro para "/#encomenda", rola até o formulário
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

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
          <Link to="/meus-pedidos" className="botao botao--secundario">
            Acompanhar meus pedidos
          </Link>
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
        {!usuario ? (
          <ConviteEntrar />
        ) : !ehCliente ? (
          <p className="texto-suave">
            Você entrou com uma conta da equipe do ateliê. Os pedidos são feitos pelas contas de
            cliente. <Link to="/painel">Ir para a área interna</Link>
          </p>
        ) : protocolo ? (
          <Alerta tipo="sucesso">
            <strong>Pedido nº {protocolo} recebido!</strong> Vamos entrar em contato pelo telefone
            da sua conta. Acompanhe a situação em <Link to="/meus-pedidos">Meus pedidos</Link>.{' '}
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
                const r = await api.post<EncomendaDoCliente>('/cliente/encomendas', dados);
                form.redefinir();
                setProtocolo(r.id);
              });
            }}
          >
            <Alerta>{erros.geral}</Alerta>
            <p className="texto-suave">
              Pedido em nome de <strong>{usuario.nome}</strong> · telefone{' '}
              <strong>{usuario.telefone}</strong>
            </p>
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
            <button type="submit" className="botao" disabled={form.enviando}>
              {form.enviando ? 'Enviando...' : 'Enviar pedido'}
            </button>
          </form>
        )}
      </section>

      <section id="acompanhar" className="cartao encomenda">
        <h2>Acompanhar meus pedidos</h2>
        <p className="texto-suave">
          {ehCliente
            ? 'Veja a situação de todos os seus pedidos num só lugar.'
            : 'Entre na sua conta para ver a situação de todos os seus pedidos.'}
        </p>
        <Link to="/meus-pedidos" className="botao botao--secundario">
          {ehCliente ? 'Ver meus pedidos' : 'Entrar e ver meus pedidos'}
        </Link>
      </section>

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

/** Para quem ainda não entrou: convite para entrar ou criar a conta antes de pedir. */
function ConviteEntrar() {
  const voltarPara = { de: '/#encomenda' };
  return (
    <div className="convite-entrar">
      <p>
        Para fazer um pedido, entre na sua conta. Assim você acompanha a situação de cada pedido sem
        precisar guardar números.
      </p>
      <div className="botoes botoes--inicio">
        <Link to="/login" state={voltarPara} className="botao">
          Entrar
        </Link>
        <Link to="/cadastro" state={voltarPara} className="botao botao--secundario">
          Criar minha conta
        </Link>
      </div>
    </div>
  );
}
