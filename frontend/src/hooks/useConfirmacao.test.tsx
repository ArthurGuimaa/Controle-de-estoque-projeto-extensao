// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useConfirmacao } from './useConfirmacao';

function TelaExclusao({ aoResponder }: { aoResponder: (ok: boolean) => void }) {
  const { confirmar, dialogo } = useConfirmacao();
  return (
    <>
      <button
        type="button"
        onClick={async () =>
          aoResponder(
            await confirmar({ titulo: 'Excluir', mensagem: 'Tem certeza?', perigo: true }),
          )
        }
      >
        Excluir item
      </button>
      {dialogo}
    </>
  );
}

describe('useConfirmacao', () => {
  it('responde true quando a pessoa confirma', async () => {
    const aoResponder = vi.fn();
    render(<TelaExclusao aoResponder={aoResponder} />);
    await userEvent.click(screen.getByRole('button', { name: 'Excluir item' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(aoResponder).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('responde false quando a pessoa cancela com Esc', async () => {
    const aoResponder = vi.fn();
    render(<TelaExclusao aoResponder={aoResponder} />);
    await userEvent.click(screen.getByRole('button', { name: 'Excluir item' }));
    await userEvent.keyboard('{Escape}');

    expect(aoResponder).toHaveBeenCalledWith(false);
  });
});
