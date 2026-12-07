import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { StatusEncomenda } from '../api/tipos';
import { useTitulo } from '../hooks/useTitulo';
import { STATUS_ENCOMENDA } from '../utils/formatar';

interface CampoProps {
  rotulo: string;
  erro?: string;
  dica?: string;
  obrigatorio?: boolean;
  children: ReactNode;
}

/** Rótulo + campo + mensagem de erro. */
export function Campo({ rotulo, erro, dica, obrigatorio, children }: CampoProps) {
  return (
    <label className={`campo ${erro ? 'campo--erro' : ''}`}>
      <span className="campo__rotulo">
        {rotulo}
        {obrigatorio && <span aria-hidden="true"> *</span>}
      </span>
      {children}
      {dica && !erro && <small className="campo__dica">{dica}</small>}
      {erro && (
        <small className="campo__erro" role="alert">
          {erro}
        </small>
      )}
    </label>
  );
}

export function Alerta({
  tipo = 'erro',
  children,
}: {
  tipo?: 'erro' | 'sucesso' | 'aviso';
  children: ReactNode;
}) {
  if (!children) return null;
  return (
    <div className={`alerta alerta--${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

export function Carregando({ texto = 'Carregando...' }: { texto?: string }) {
  return (
    <p className="carregando" role="status">
      {texto}
    </p>
  );
}

/** Linhas cinza pulsando no lugar da lista enquanto os dados chegam (a página não "pula"). */
export function EsqueletoLista({ linhas = 5 }: { linhas?: number }) {
  return (
    <div className="esqueleto" role="status">
      <span className="so-leitor-de-tela">Carregando...</span>
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="esqueleto__linha" aria-hidden="true" />
      ))}
    </div>
  );
}

export function StatusBadge({ status }: { status: StatusEncomenda }) {
  return <span className={`badge badge--${status.toLowerCase()}`}>{STATUS_ENCOMENDA[status]}</span>;
}

interface CampoBuscaProps {
  valor: string;
  aoMudar: (valor: string) => void;
  placeholder?: string;
}

export function CampoBusca({ valor, aoMudar, placeholder = 'Buscar...' }: CampoBuscaProps) {
  return (
    <input
      type="search"
      className="busca"
      value={valor}
      placeholder={placeholder}
      aria-label={placeholder}
      onChange={(e) => aoMudar(e.target.value)}
    />
  );
}

interface PaginacaoProps {
  pagina: number;
  totalPaginas: number;
  total: number;
  aoMudar: (pagina: number) => void;
}

export function Paginacao({ pagina, totalPaginas, total, aoMudar }: PaginacaoProps) {
  return (
    <nav className="paginacao" aria-label="Paginação">
      <button
        type="button"
        className="botao botao--secundario"
        disabled={pagina <= 1}
        onClick={() => aoMudar(pagina - 1)}
      >
        ‹ Anterior
      </button>
      <span>
        Página {pagina} de {totalPaginas} · {total} registro(s)
      </span>
      <button
        type="button"
        className="botao botao--secundario"
        disabled={pagina >= totalPaginas}
        onClick={() => aoMudar(pagina + 1)}
      >
        Próxima ›
      </button>
    </nav>
  );
}

interface ModalProps {
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
}

const SELETOR_FOCAVEL =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Janela sobre a página. Acessível pelo teclado: fecha com Esc, leva o foco para dentro
 * ao abrir (e o mantém lá com Tab), devolve o foco ao botão que a abriu e trava a rolagem
 * da página de trás.
 */
export function Modal({ titulo, aoFechar, children }: ModalProps) {
  const idTitulo = useId();
  const caixa = useRef<HTMLDivElement>(null);
  // guarda a versão mais recente de aoFechar sem precisar refazer o efeito abaixo
  const aoFecharAtual = useRef(aoFechar);
  useEffect(() => {
    aoFecharAtual.current = aoFechar;
  });

  useEffect(() => {
    const focoAnterior = document.activeElement as HTMLElement | null;
    const rolagemAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focaveis = () =>
      Array.from(caixa.current?.querySelectorAll<HTMLElement>(SELETOR_FOCAVEL) ?? []);
    // foca o primeiro campo do conteúdo (pula o "×" do topo); se não houver, o próprio modal
    const primeiro = focaveis().find((el) => !el.closest('.modal__topo'));
    (primeiro ?? caixa.current)?.focus();

    function aoTeclar(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        aoFecharAtual.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const lista = focaveis();
      if (lista.length === 0) return;
      const inicio = lista[0];
      const fim = lista[lista.length - 1];
      if (e.shiftKey && document.activeElement === inicio) {
        e.preventDefault();
        fim.focus();
      } else if (!e.shiftKey && document.activeElement === fim) {
        e.preventDefault();
        inicio.focus();
      }
    }

    document.addEventListener('keydown', aoTeclar);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.style.overflow = rolagemAnterior;
      focoAnterior?.focus();
    };
  }, []);

  return (
    <div
      className="modal__fundo"
      onMouseDown={(e) => {
        // fecha só com clique no fundo (não ao arrastar uma seleção de dentro para fora)
        if (e.target === e.currentTarget) aoFechar();
      }}
    >
      <div
        ref={caixa}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
      >
        <header className="modal__topo">
          <h2 id={idTitulo}>{titulo}</h2>
          <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}>
            ×
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

interface DialogoConfirmacaoProps {
  titulo: string;
  mensagem: ReactNode;
  textoConfirmar?: string;
  perigo?: boolean;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}

/** Pergunta "tem certeza?" no lugar do confirm() do navegador. O foco começa em Cancelar. */
export function DialogoConfirmacao({
  titulo,
  mensagem,
  textoConfirmar = 'Confirmar',
  perigo = false,
  aoConfirmar,
  aoCancelar,
}: DialogoConfirmacaoProps) {
  return (
    <Modal titulo={titulo} aoFechar={aoCancelar}>
      <p>{mensagem}</p>
      <div className="botoes">
        <button type="button" className="botao botao--secundario" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="button"
          className={`botao ${perigo ? 'botao--perigo' : ''}`}
          onClick={aoConfirmar}
        >
          {textoConfirmar}
        </button>
      </div>
    </Modal>
  );
}

interface CabecalhoPaginaProps {
  titulo: string;
  /** Texto da aba do navegador, quando deve ser diferente do título (ex.: no Painel). */
  tituloAba?: string;
  children?: ReactNode;
}

export function CabecalhoPagina({ titulo, tituloAba, children }: CabecalhoPaginaProps) {
  useTitulo(tituloAba ?? titulo);
  return (
    <div className="cabecalho-pagina">
      <h1>{titulo}</h1>
      {children && <div className="cabecalho-pagina__acoes">{children}</div>}
    </div>
  );
}
