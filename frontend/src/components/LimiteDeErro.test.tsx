// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LimiteDeErro } from './LimiteDeErro';

function ComponenteQuebrado(): never {
  throw new Error('falhou');
}

describe('LimiteDeErro', () => {
  it('mostra uma mensagem amigável quando um componente quebra', () => {
    // o React e o próprio componente registram o erro no console; aqui isso é esperado
    const silenciar = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <LimiteDeErro>
        <ComponenteQuebrado />
      </LimiteDeErro>,
    );
    expect(screen.getByRole('heading', { name: 'Algo deu errado' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Recarregar' })).toBeTruthy();
    silenciar.mockRestore();
  });

  it('não interfere quando está tudo certo', () => {
    render(
      <LimiteDeErro>
        <p>Conteúdo</p>
      </LimiteDeErro>,
    );
    expect(screen.getByText('Conteúdo')).toBeTruthy();
  });
});
