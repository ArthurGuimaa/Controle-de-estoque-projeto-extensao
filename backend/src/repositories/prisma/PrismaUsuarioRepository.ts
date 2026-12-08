import { randomUUID } from 'node:crypto';
import type { Prisma, Usuario as UsuarioDb } from '@prisma/client';
import type { Usuario, UsuarioComSenha } from '../../domain/entidades.js';
import { PaginatedResult } from '../../domain/PaginatedResult.js';
import type {
  FiltroUsuario,
  IUsuarioRepository,
  UsuarioAtualizarDados,
  UsuarioCriarDados,
} from '../interfaces/index.js';
import { type DbClient, textoContem } from './cliente.js';

function semSenha(u: UsuarioDb): Usuario {
  return {
    id: u.id,
    nome: u.nome,
    email: u.email,
    telefone: u.telefone,
    perfil: u.perfil,
    ativo: u.ativo,
    criadoEm: u.criadoEm,
  };
}

export class PrismaUsuarioRepository implements IUsuarioRepository {
  constructor(private readonly db: DbClient) {}

  async listar(filtro: FiltroUsuario): Promise<PaginatedResult<Usuario>> {
    const contem = textoContem(filtro.busca);
    const where: Prisma.UsuarioWhereInput = {
      excluidoEm: null,
      perfil: filtro.perfil,
      ...(contem && { OR: [{ nome: contem }, { email: contem }] }),
    };
    const [itens, total] = await Promise.all([
      this.db.usuario.findMany({
        where,
        orderBy: { nome: 'asc' },
        skip: PaginatedResult.calcularSkip(filtro),
        take: filtro.porPagina,
      }),
      this.db.usuario.count({ where }),
    ]);
    return new PaginatedResult(itens.map(semSenha), total, filtro.pagina, filtro.porPagina);
  }

  // contas excluídas (arquivadas) não são encontradas: não entram e não aparecem
  async buscarPorId(id: number): Promise<Usuario | null> {
    const u = await this.db.usuario.findFirst({ where: { id, excluidoEm: null } });
    return u ? semSenha(u) : null;
  }

  async buscarPorIdComSenha(id: number): Promise<UsuarioComSenha | null> {
    const u = await this.db.usuario.findFirst({ where: { id, excluidoEm: null } });
    return u ? { ...semSenha(u), senhaHash: u.senhaHash } : null;
  }

  async buscarPorEmailComSenha(email: string): Promise<UsuarioComSenha | null> {
    const u = await this.db.usuario.findFirst({
      where: { email: email.toLowerCase(), excluidoEm: null },
    });
    return u ? { ...semSenha(u), senhaHash: u.senhaHash } : null;
  }

  async criar(dados: UsuarioCriarDados): Promise<Usuario> {
    const u = await this.db.usuario.create({
      data: { ...dados, email: dados.email.toLowerCase() },
    });
    return semSenha(u);
  }

  async atualizar(id: number, dados: UsuarioAtualizarDados): Promise<Usuario> {
    const u = await this.db.usuario.update({
      where: { id },
      data: { ...dados, email: dados.email?.toLowerCase() },
    });
    return semSenha(u);
  }

  async atualizarSenha(id: number, senhaHash: string): Promise<void> {
    await this.db.usuario.update({ where: { id }, data: { senhaHash } });
  }

  async contarAdminsAtivos(): Promise<number> {
    return this.db.usuario.count({ where: { perfil: 'ADMIN', ativo: true, excluidoEm: null } });
  }

  async contarMovimentacoes(id: number): Promise<number> {
    return this.db.movimentacao.count({ where: { usuarioId: id } });
  }

  /** Apaga a conta de vez (só para quem não tem movimentações). */
  async remover(id: number): Promise<void> {
    await this.db.usuario.delete({ where: { id } });
  }

  async arquivar(id: number): Promise<void> {
    await this.db.usuario.update({
      where: { id },
      data: {
        ativo: false,
        excluidoEm: new Date(),
        email: `excluido-${id}@conta-excluida.local`, // libera o e-mail para uma conta nova
        telefone: null,
        senhaHash: randomUUID(), // não é um hash válido: nenhuma senha funciona
      },
    });
  }
}
