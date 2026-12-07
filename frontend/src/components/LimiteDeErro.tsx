import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface Estado {
  erro: Error | null;
}

/**
 * Error Boundary: se algum componente quebrar ao desenhar a tela, mostra uma mensagem
 * amigável em vez de deixar a página em branco. (O React só oferece isso com classe.)
 */
export class LimiteDeErro extends Component<Props, Estado> {
  state: Estado = { erro: null };

  static getDerivedStateFromError(erro: Error): Estado {
    return { erro };
  }

  componentDidCatch(erro: Error, info: ErrorInfo) {
    console.error('Erro ao desenhar a tela:', erro, info.componentStack);
  }

  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div className="cartao texto-longo" role="alert">
        <h1>Algo deu errado</h1>
        <p>
          Esta tela teve um problema inesperado. Recarregue a página; se o erro continuar, avise
          quem cuida do sistema.
        </p>
        <div className="botoes">
          <a href="/" className="botao botao--secundario">
            Ir para o início
          </a>
          <button type="button" className="botao" onClick={() => window.location.reload()}>
            Recarregar
          </button>
        </div>
      </div>
    );
  }
}
