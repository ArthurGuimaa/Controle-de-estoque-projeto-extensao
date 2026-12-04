import type { ReactNode } from 'react';
import type { StatusEncomenda } from '../api/tipos';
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

export function Modal({ titulo, aoFechar, children }: ModalProps) {
  return (
    <div className="modal__fundo" onClick={aoFechar}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal__topo">
          <h2>{titulo}</h2>
          <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}>
            ×
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function CabecalhoPagina({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="cabecalho-pagina">
      <h1>{titulo}</h1>
      {children && <div className="cabecalho-pagina__acoes">{children}</div>}
    </div>
  );
}
