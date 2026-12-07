import { useCallback, useState, type ReactNode } from 'react';
import { DialogoConfirmacao } from '../components/ui';

export interface OpcoesConfirmacao {
  titulo: string;
  mensagem: ReactNode;
  textoConfirmar?: string;
  perigo?: boolean;
}

interface Pedido extends OpcoesConfirmacao {
  responder: (confirmado: boolean) => void;
}

/**
 * Substitui o confirm() do navegador por um diálogo do próprio sistema.
 *
 * Uso:
 *   const { confirmar, dialogo } = useConfirmacao();
 *   if (!(await confirmar({ titulo: 'Excluir', mensagem: '...', perigo: true }))) return;
 *   ...
 *   return <>{...}{dialogo}</>;
 */
export function useConfirmacao() {
  const [pedido, setPedido] = useState<Pedido | null>(null);

  const confirmar = useCallback(
    (opcoes: OpcoesConfirmacao) =>
      new Promise<boolean>((resolve) => setPedido({ ...opcoes, responder: resolve })),
    [],
  );

  function responder(confirmado: boolean) {
    pedido?.responder(confirmado);
    setPedido(null);
  }

  const dialogo = pedido ? (
    <DialogoConfirmacao
      titulo={pedido.titulo}
      mensagem={pedido.mensagem}
      textoConfirmar={pedido.textoConfirmar}
      perigo={pedido.perigo}
      aoConfirmar={() => responder(true)}
      aoCancelar={() => responder(false)}
    />
  ) : null;

  return { confirmar, dialogo };
}
