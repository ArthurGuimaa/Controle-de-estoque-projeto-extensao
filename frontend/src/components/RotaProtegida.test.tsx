// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Perfil, Usuario } from '../api/tipos';
import { AuthContext, type AuthContextValor } from '../contexts/authContexto';
import { RotaProtegida } from './RotaProtegida';

function auth(perfil: Perfil | null): AuthContextValor {
  const usuario: Usuario | null = perfil
    ? {
        id: 1,
        nome: 'Maria',
        email: 'maria@atelie.local',
        telefone: null,
        perfil,
        ativo: true,
        criadoEm: '',
      }
    : null;
  return {
    usuario,
    carregando: false,
    entrar: async () => usuario!,
    cadastrar: async () => usuario!,
    atualizarDados: () => undefined,
    sair: () => undefined,
    temPerfil: (...perfis) => Boolean(usuario && perfis.includes(usuario.perfil)),
  };
}

function desenhar(perfil: Perfil | null, perfisDaRota?: Perfil[], seNegado?: string) {
  render(
    <AuthContext.Provider value={auth(perfil)}>
      <MemoryRouter initialEntries={['/relatorios']}>
        <Routes>
          <Route path="/login" element={<p>Tela de login</p>} />
          <Route path="/" element={<p>Vitrine</p>} />
          <Route
            path="/relatorios"
            element={
              <RotaProtegida perfis={perfisDaRota} seNegado={seNegado}>
                <p>Relatórios</p>
              </RotaProtegida>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('RotaProtegida', () => {
  it('manda para o login quem não entrou', () => {
    desenhar(null);
    expect(screen.getByText('Tela de login')).toBeTruthy();
  });

  it('bloqueia o operador numa página só de administrador', () => {
    desenhar('OPERADOR', ['ADMIN']);
    expect(screen.queryByText('Relatórios')).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain('não tem permissão');
  });

  it('mostra a página para o administrador', () => {
    desenhar('ADMIN', ['ADMIN']);
    expect(screen.getByText('Relatórios')).toBeTruthy();
  });

  it('manda o cliente de volta para a vitrine se tentar abrir a área interna', () => {
    desenhar('CLIENTE', ['ADMIN', 'OPERADOR'], '/');
    expect(screen.queryByText('Relatórios')).toBeNull();
    expect(screen.getByText('Vitrine')).toBeTruthy();
  });
});
