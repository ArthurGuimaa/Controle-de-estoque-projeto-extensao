import { beforeEach, describe, expect, it } from 'vitest';
import { NaoEncontradoError, RegraDeNegocioError, ValidacaoError } from '../src/domain/erros.js';
import { EncomendaService } from '../src/services/EncomendaService.js';
import { EncomendaMemoria, ProdutoMemoria } from './fakes.js';

describe('EncomendaService', () => {
  let encomendas: EncomendaMemoria;
  let produtos: ProdutoMemoria;
  let service: EncomendaService;
  const pedido = {
    nomeCliente: 'Cliente Teste',
    telefone: '(62) 90000-0000',
    descricao: 'Barra de calça',
    consentimento: true,
  };

  beforeEach(() => {
    encomendas = new EncomendaMemoria();
    produtos = new ProdutoMemoria();
    service = new EncomendaService(encomendas, produtos);
  });

  it('cria o pedido público como RECEBIDA e não devolve dados pessoais', async () => {
    const resposta = await service.criarPublica(pedido);
    expect(resposta).toEqual({ id: 1, status: 'RECEBIDA' });
  });

  it('exige o aceite do aviso de privacidade (LGPD)', async () => {
    await expect(service.criarPublica({ ...pedido, consentimento: false })).rejects.toThrow(
      ValidacaoError,
    );
  });

  it('não aceita pedido de produto que não está no catálogo público', async () => {
    const oculto = await produtos.criar({ nome: 'Oculto', visivelPublico: false, materiais: [] });
    await expect(service.criarPublica({ ...pedido, produtoId: oculto.id })).rejects.toThrow(
      NaoEncontradoError,
    );
  });

  it('segue o fluxo RECEBIDA → EM_PRODUCAO → PRONTA → ENTREGUE', async () => {
    const { id } = await service.criarPublica(pedido);
    await service.atualizarStatus(id, 'EM_PRODUCAO');
    await service.atualizarStatus(id, 'PRONTA');
    const entregue = await service.atualizarStatus(id, 'ENTREGUE', 'Retirou no ateliê');
    expect(entregue.status).toBe('ENTREGUE');
    expect(entregue.observacaoInterna).toBe('Retirou no ateliê');
  });

  it('deixa o cliente consultar o pedido com número e telefone, sem devolver dados pessoais', async () => {
    const { id } = await service.criarPublica(pedido);
    await service.atualizarStatus(id, 'EM_PRODUCAO');
    // o telefone pode ser digitado com ou sem pontuação
    const consulta = await service.consultarPublica(id, '62900000000');
    expect(consulta).toMatchObject({ id, status: 'EM_PRODUCAO', produto: null });
    expect(consulta).not.toHaveProperty('nomeCliente');
    expect(consulta).not.toHaveProperty('telefone');
  });

  it('não revela o pedido se o telefone não confere ou o número não existe', async () => {
    const { id } = await service.criarPublica(pedido);
    await expect(service.consultarPublica(id, '(62) 91111-1111')).rejects.toThrow(
      NaoEncontradoError,
    );
    await expect(service.consultarPublica(999, pedido.telefone)).rejects.toThrow(
      NaoEncontradoError,
    );
  });

  it('não permite pular etapas nem reabrir encomenda entregue ou cancelada', async () => {
    const { id } = await service.criarPublica(pedido);
    await expect(service.atualizarStatus(id, 'ENTREGUE')).rejects.toThrow(RegraDeNegocioError);
    await service.atualizarStatus(id, 'CANCELADA');
    await expect(service.atualizarStatus(id, 'EM_PRODUCAO')).rejects.toThrow(RegraDeNegocioError);
  });
});
