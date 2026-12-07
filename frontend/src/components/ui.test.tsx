// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DialogoConfirmacao, EsqueletoLista, Modal } from './ui';

function TelaComModal() {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAberto(true)}>
        Abrir
      </button>
      {aberto && (
        <Modal titulo="Nova categoria" aoFechar={() => setAberto(false)}>
          <input aria-label="Nome" />
          <button type="button">Salvar</button>
        </Modal>
      )}
    </>
  );
}

describe('Modal', () => {
  it('leva o foco para o primeiro campo e trava a rolagem da página', async () => {
    render(<TelaComModal />);
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));

    expect(screen.getByRole('dialog', { name: 'Nova categoria' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText('Nome'));
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('fecha com Esc e devolve o foco ao botão que abriu', async () => {
    render(<TelaComModal />);
    const abrir = screen.getByRole('button', { name: 'Abrir' });
    await userEvent.click(abrir);
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(abrir);
    expect(document.body.style.overflow).toBe('');
  });

  it('mantém o foco dentro do modal ao usar Tab', async () => {
    render(<TelaComModal />);
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));
    await userEvent.tab(); // Nome → Salvar
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Salvar' }));
    await userEvent.tab(); // Salvar → volta para o início (botão Fechar)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Fechar' }));
  });
});

describe('DialogoConfirmacao', () => {
  it('começa com o foco em Cancelar e confirma ao clicar no botão principal', async () => {
    const aoConfirmar = vi.fn();
    const aoCancelar = vi.fn();
    render(
      <DialogoConfirmacao
        titulo="Excluir material"
        mensagem="Excluir o material Linho?"
        textoConfirmar="Excluir"
        perigo
        aoConfirmar={aoConfirmar}
        aoCancelar={aoCancelar}
      />,
    );

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancelar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(aoConfirmar).toHaveBeenCalledOnce();
    expect(aoCancelar).not.toHaveBeenCalled();
  });
});

describe('EsqueletoLista', () => {
  it('avisa o leitor de tela que está carregando e desenha as linhas', () => {
    const { container } = render(<EsqueletoLista linhas={3} />);
    expect(screen.getByRole('status').textContent).toContain('Carregando');
    expect(container.querySelectorAll('.esqueleto__linha')).toHaveLength(3);
  });
});
