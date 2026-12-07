import { beforeEach, describe, expect, it } from 'vitest';
import {
  AcessoNegadoError,
  NaoEncontradoError,
  RegraDeNegocioError,
  ValidacaoError,
} from '../src/domain/erros.js';
import { EncomendaService } from '../src/services/EncomendaService.js';
import { EncomendaMemoria, ProdutoMemoria, UsuarioMemoria } from './fakes.js';

describe('EncomendaService', () => {
  let encomendas: EncomendaMemoria;
  let produtos: ProdutoMemoria;
  let usuarios: UsuarioMemoria;
  let service: EncomendaService;
  let clienteId: number;
  const pedido = { descricao: 'Barra de calça' };

  beforeEach(async () => {
    encomendas = new EncomendaMemoria();
    produtos = new ProdutoMemoria();
    usuarios = new UsuarioMemoria();
    service = new EncomendaService(encomendas, produtos, usuarios);
    const cliente = await usuarios.criar({
      nome: 'Cliente Teste',
      email: 'cliente@exemplo.com',
      telefone: '(62) 90000-0000',
      senhaHash: 'x',
      perfil: 'CLIENTE',
    });
    clienteId = cliente.id;
  });

  it('cria o pedido do cliente como RECEBIDA, com nome e telefone da conta', async () => {
    const criado = await service.criarDoCliente(clienteId, pedido);
    expect(criado).toMatchObject({ id: 1, status: 'RECEBIDA', descricao: 'Barra de calça' });
    const interno = await service.buscar(criado.id);
    expect(interno).toMatchObject({
      nomeCliente: 'Cliente Teste',
      telefone: '(62) 90000-0000',
      clienteId,
      consentimento: true,
    });
  });

  it('a resposta ao cliente não traz telefone nem observações internas', async () => {
    const criado = await service.criarDoCliente(clienteId, pedido);
    await service.atualizarStatus(criado.id, 'EM_PRODUCAO', 'Cliente pediu urgência');
    const { itens } = await service.listarDoCliente(clienteId, { pagina: 1, porPagina: 10 });
    expect(itens[0]).toMatchObject({ id: criado.id, status: 'EM_PRODUCAO' });
    expect(itens[0]).not.toHaveProperty('telefone');
    expect(itens[0]).not.toHaveProperty('observacaoInterna');
    expect(itens[0]).not.toHaveProperty('nomeCliente');
  });

  it('cada cliente vê só os próprios pedidos', async () => {
    const outro = await usuarios.criar({
      nome: 'Outra Cliente',
      email: 'outra@exemplo.com',
      telefone: '(62) 91111-1111',
      senhaHash: 'x',
      perfil: 'CLIENTE',
    });
    await service.criarDoCliente(clienteId, pedido);
    await service.criarDoCliente(outro.id, { descricao: 'Ajuste de vestido' });
    const meus = await service.listarDoCliente(clienteId, { pagina: 1, porPagina: 10 });
    expect(meus.total).toBe(1);
    expect(meus.itens[0].descricao).toBe('Barra de calça');
  });

  it('só contas de cliente fazem pedidos pela vitrine', async () => {
    const equipe = await usuarios.criar({
      nome: 'Operadora',
      email: 'op@atelie.local',
      senhaHash: 'x',
      perfil: 'OPERADOR',
    });
    await expect(service.criarDoCliente(equipe.id, pedido)).rejects.toThrow(AcessoNegadoError);
  });

  it('cliente desativado não consegue fazer pedido', async () => {
    await usuarios.atualizar(clienteId, { ativo: false });
    await expect(service.criarDoCliente(clienteId, pedido)).rejects.toThrow(AcessoNegadoError);
  });

  it('exige telefone na conta para o ateliê poder entrar em contato', async () => {
    const semTelefone = await usuarios.criar({
      nome: 'Sem Telefone',
      email: 'sem@exemplo.com',
      senhaHash: 'x',
      perfil: 'CLIENTE',
    });
    await expect(service.criarDoCliente(semTelefone.id, pedido)).rejects.toThrow(ValidacaoError);
  });

  it('não aceita pedido de produto que não está no catálogo público', async () => {
    const oculto = await produtos.criar({ nome: 'Oculto', visivelPublico: false, materiais: [] });
    await expect(
      service.criarDoCliente(clienteId, { ...pedido, produtoId: oculto.id }),
    ).rejects.toThrow(NaoEncontradoError);
  });

  it('segue o fluxo RECEBIDA → EM_PRODUCAO → PRONTA → ENTREGUE', async () => {
    const { id } = await service.criarDoCliente(clienteId, pedido);
    await service.atualizarStatus(id, 'EM_PRODUCAO');
    await service.atualizarStatus(id, 'PRONTA');
    const entregue = await service.atualizarStatus(id, 'ENTREGUE', 'Retirou no ateliê');
    expect(entregue.status).toBe('ENTREGUE');
    expect(entregue.observacaoInterna).toBe('Retirou no ateliê');
  });

  it('não permite pular etapas nem reabrir encomenda entregue ou cancelada', async () => {
    const { id } = await service.criarDoCliente(clienteId, pedido);
    await expect(service.atualizarStatus(id, 'ENTREGUE')).rejects.toThrow(RegraDeNegocioError);
    await service.atualizarStatus(id, 'CANCELADA');
    await expect(service.atualizarStatus(id, 'EM_PRODUCAO')).rejects.toThrow(RegraDeNegocioError);
  });
});
