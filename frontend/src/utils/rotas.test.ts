import { describe, expect, it } from 'vitest';
import type { Usuario } from '../api/tipos';
import { destinoAposEntrar } from './rotas';

const usuario = (perfil: Usuario['perfil']): Usuario => ({
  id: 1,
  nome: 'Teste',
  email: 't@exemplo.com',
  telefone: null,
  perfil,
  ativo: true,
  criadoEm: '',
});

describe('destino depois de entrar', () => {
  it('leva cada perfil para o seu início', () => {
    expect(destinoAposEntrar(usuario('CLIENTE'))).toBe('/');
    expect(destinoAposEntrar(usuario('ADMIN'))).toBe('/painel');
    expect(destinoAposEntrar(usuario('OPERADOR'))).toBe('/painel');
  });

  it('volta para o formulário de pedido quando o cliente veio de lá', () => {
    expect(destinoAposEntrar(usuario('CLIENTE'), '/#encomenda')).toBe('/#encomenda');
  });

  it('nunca manda cliente para a área interna, nem a equipe para "Meus pedidos"', () => {
    expect(destinoAposEntrar(usuario('CLIENTE'), '/materiais')).toBe('/');
    expect(destinoAposEntrar(usuario('ADMIN'), '/meus-pedidos')).toBe('/painel');
  });
});
