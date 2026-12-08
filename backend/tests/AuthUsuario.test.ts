import { beforeEach, describe, expect, it } from 'vitest';
import {
  ConflitoError,
  NaoAutenticadoError,
  RegraDeNegocioError,
  ValidacaoError,
} from '../src/domain/erros.js';
import { AuthService } from '../src/services/AuthService.js';
import { UsuarioService } from '../src/services/UsuarioService.js';
import { HasherFalso, TokenFalso, UsuarioMemoria } from './fakes.js';

describe('Login e usuários', () => {
  let usuarios: UsuarioMemoria;
  let auth: AuthService;
  let service: UsuarioService;

  beforeEach(async () => {
    usuarios = new UsuarioMemoria();
    const hasher = new HasherFalso();
    auth = new AuthService(usuarios, hasher, new TokenFalso());
    service = new UsuarioService(usuarios, hasher);
    await service.criar({
      nome: 'Ana',
      email: 'ANA@atelie.local',
      senha: 'senha-forte',
      perfil: 'ADMIN',
    });
  });

  it('guarda a senha como hash, nunca em texto puro', async () => {
    const salvo = await usuarios.buscarPorEmailComSenha('ana@atelie.local');
    expect(salvo?.senhaHash).not.toBe('senha-forte');
  });

  it('faz login com e-mail (sem diferenciar maiúsculas) e senha corretos', async () => {
    const { token, usuario } = await auth.login('Ana@Atelie.local', 'senha-forte');
    expect(token).toBe('token:1');
    expect(usuario).not.toHaveProperty('senhaHash');
  });

  it('recusa senha errada e usuário desativado', async () => {
    await expect(auth.login('ana@atelie.local', 'errada')).rejects.toThrow(NaoAutenticadoError);
    await service.criar({
      nome: 'Bia',
      email: 'bia@atelie.local',
      senha: 'senha-forte',
      perfil: 'ADMIN',
    });
    await usuarios.atualizar(1, { ativo: false });
    await expect(auth.login('ana@atelie.local', 'senha-forte')).rejects.toThrow(
      NaoAutenticadoError,
    );
  });

  it('não cria dois usuários com o mesmo e-mail', async () => {
    await expect(
      service.criar({
        nome: 'Outra',
        email: 'ana@atelie.local',
        senha: 'senha-forte',
        perfil: 'OPERADOR',
      }),
    ).rejects.toThrow(ConflitoError);
  });

  it('troca de senha exige a senha atual correta', async () => {
    await expect(auth.alterarSenha(1, 'errada', 'nova-senha-1')).rejects.toThrow(ValidacaoError);
    await auth.alterarSenha(1, 'senha-forte', 'nova-senha-1');
    await expect(auth.login('ana@atelie.local', 'nova-senha-1')).resolves.toBeDefined();
  });

  it('mantém pelo menos um administrador ativo', async () => {
    const ana = { id: 1, nome: 'Ana', email: 'ana@atelie.local', perfil: 'ADMIN' as const };
    await expect(service.desativar(1, ana)).rejects.toThrow(RegraDeNegocioError);
    const outro = await service.criar({
      nome: 'Caio',
      email: 'caio@atelie.local',
      senha: 'senha-forte',
      perfil: 'OPERADOR',
    });
    await expect(
      service.atualizar(1, { perfil: 'OPERADOR' }, { ...ana, id: outro.id }),
    ).rejects.toThrow(RegraDeNegocioError);
  });

  describe('cadastro de cliente pela vitrine', () => {
    const novo = {
      nome: 'Maria Cliente',
      email: 'Maria@Exemplo.com',
      telefone: '(62) 98888-7777',
      senha: 'senha-forte',
    };

    it('cria a conta sempre como CLIENTE e já devolve o token', async () => {
      const { token, usuario } = await auth.cadastrarCliente(novo);
      expect(token).toBe(`token:${usuario.id}`);
      expect(usuario).toMatchObject({
        perfil: 'CLIENTE',
        email: 'maria@exemplo.com',
        telefone: '(62) 98888-7777',
      });
      expect(usuario).not.toHaveProperty('senhaHash');
      const salvo = await usuarios.buscarPorEmailComSenha('maria@exemplo.com');
      expect(salvo?.senhaHash).not.toBe('senha-forte');
    });

    it('o cliente cadastrado consegue entrar com e-mail e senha', async () => {
      await auth.cadastrarCliente(novo);
      const { usuario } = await auth.login('maria@exemplo.com', 'senha-forte');
      expect(usuario.perfil).toBe('CLIENTE');
    });

    it('não deixa criar conta com e-mail já usado (nem o da equipe)', async () => {
      await expect(auth.cadastrarCliente({ ...novo, email: 'ana@atelie.local' })).rejects.toThrow(
        ConflitoError,
      );
    });
  });

  it('filtra a lista de usuários por perfil', async () => {
    await auth.cadastrarCliente({
      nome: 'Cliente',
      email: 'c@exemplo.com',
      telefone: '(62) 90000-0000',
      senha: 'senha-forte',
    });
    const clientes = await service.listar({ pagina: 1, porPagina: 10, perfil: 'CLIENTE' });
    expect(clientes.itens.map((u) => u.email)).toEqual(['c@exemplo.com']);
  });

  it('a Chefe edita nome, e-mail e telefone de uma conta', async () => {
    const ana = { id: 1, nome: 'Ana', email: 'ana@atelie.local', perfil: 'ADMIN' as const };
    const editado = await service.atualizar(
      1,
      { nome: 'Erica Nunes Carneiro', email: 'erica@atelie.local', telefone: '(62) 98201-3888' },
      ana,
    );
    expect(editado).toMatchObject({
      nome: 'Erica Nunes Carneiro',
      email: 'erica@atelie.local',
      telefone: '(62) 98201-3888',
      perfil: 'ADMIN',
    });
    await expect(auth.login('erica@atelie.local', 'senha-forte')).resolves.toBeDefined();
  });

  it('não deixa trocar para um e-mail que outra conta já usa', async () => {
    const ana = { id: 1, nome: 'Ana', email: 'ana@atelie.local', perfil: 'ADMIN' as const };
    const bia = await service.criar({
      nome: 'Bia',
      email: 'bia@atelie.local',
      senha: 'senha-forte',
      perfil: 'OPERADOR',
    });
    await expect(service.atualizar(bia.id, { email: 'ana@atelie.local' }, ana)).rejects.toThrow(
      ConflitoError,
    );
  });

  describe('a Chefe exclui contas', () => {
    const ana = { id: 1, nome: 'Ana', email: 'ana@atelie.local', perfil: 'ADMIN' as const };
    const novaOperadora = () =>
      service.criar({
        nome: 'Bia',
        email: 'bia@atelie.local',
        senha: 'senha-forte',
        perfil: 'OPERADOR',
      });

    it('apaga de vez quem não registrou nenhuma movimentação', async () => {
      const bia = await novaOperadora();
      const r = await service.excluir(bia.id, ana);
      expect(r).toEqual({ modo: 'apagada', movimentacoes: 0 });
      expect(usuarios.itens.has(bia.id)).toBe(false);
      expect(usuarios.arquivados.has(bia.id)).toBe(false);
    });

    it('arquiva quem tem histórico: sai da lista, não entra mais e o nome fica no histórico', async () => {
      const bia = await novaOperadora();
      usuarios.movimentacoes.set(bia.id, 12);
      const r = await service.excluir(bia.id, ana);
      expect(r).toEqual({ modo: 'arquivada', movimentacoes: 12 });
      const lista = await service.listar({ pagina: 1, porPagina: 10 });
      expect(lista.itens.map((u) => u.email)).not.toContain('bia@atelie.local');
      await expect(auth.login('bia@atelie.local', 'senha-forte')).rejects.toThrow(
        NaoAutenticadoError,
      );
      expect(usuarios.arquivados.get(bia.id)?.nome).toBe('Bia');
    });

    it('libera o e-mail para criar uma conta nova depois', async () => {
      const bia = await novaOperadora();
      usuarios.movimentacoes.set(bia.id, 3);
      await service.excluir(bia.id, ana);
      await expect(novaOperadora()).resolves.toMatchObject({ email: 'bia@atelie.local' });
    });

    it('ninguém exclui a própria conta', async () => {
      await expect(service.excluir(1, ana)).rejects.toThrow(RegraDeNegocioError);
    });

    it('não deixa o sistema sem nenhuma conta Chefe ativa', async () => {
      const duda = await service.criar({
        nome: 'Duda',
        email: 'duda@atelie.local',
        senha: 'senha-forte',
        perfil: 'ADMIN',
      });
      const quemExclui = { ...ana, id: duda.id, email: duda.email };
      await service.desativar(duda.id, ana); // agora a Ana é a única Chefe ativa
      await expect(service.excluir(1, quemExclui)).rejects.toThrow(RegraDeNegocioError);
    });
  });
});
