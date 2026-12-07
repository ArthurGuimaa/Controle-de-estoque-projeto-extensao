// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NOME_ATELIE } from '../utils/config';
import { useTitulo } from './useTitulo';

describe('useTitulo', () => {
  it('coloca o nome da página na aba e restaura ao sair', () => {
    document.title = 'Anterior';
    const { unmount } = renderHook(() => useTitulo('Materiais'));
    expect(document.title).toBe(`Materiais · ${NOME_ATELIE}`);
    unmount();
    expect(document.title).toBe('Anterior');
  });

  it('usa só o nome do ateliê quando não há título', () => {
    renderHook(() => useTitulo());
    expect(document.title).toBe(NOME_ATELIE);
  });
});
