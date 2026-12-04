import type { Usuario } from '../domain/entidades.js';
import { NaoAutenticadoError, ValidacaoError } from '../domain/erros.js';
import type { UsuarioAutenticado } from '../domain/tipos.js';
import type { IPasswordHasher, ITokenService } from '../infra/seguranca.js';
import type { IUsuarioRepository } from '../repositories/interfaces/index.js';

export interface ResultadoLogin {
  token: string;
  usuario: Usuario;
}

export class AuthService {
  constructor(
    private readonly usuarios: IUsuarioRepository,
    private readonly hasher: IPasswordHasher,
    private readonly tokens: ITokenService,
  ) {}

  async login(email: string, senha: string): Promise<ResultadoLogin> {
    const usuario = await this.usuarios.buscarPorEmailComSenha(email.trim());
    // mesma mensagem para e-mail ou senha errados, para não revelar quais e-mails existem
    const senhaConfere = usuario ? await this.hasher.comparar(senha, usuario.senhaHash) : false;
    if (!usuario || !senhaConfere) {
      throw new NaoAutenticadoError('E-mail ou senha incorretos.');
    }
    if (!usuario.ativo) {
      throw new NaoAutenticadoError('Este usuário está desativado. Fale com o administrador.');
    }
    const { senhaHash: _senhaHash, ...dados } = usuario;
    return { token: this.tokens.gerar(dados), usuario: dados };
  }

  /** Valida o token e confere se o usuário ainda existe e está ativo. */
  async autenticar(token: string): Promise<UsuarioAutenticado> {
    const dadosToken = this.tokens.verificar(token);
    const usuario = await this.usuarios.buscarPorId(dadosToken.id);
    if (!usuario || !usuario.ativo) {
      throw new NaoAutenticadoError('Usuário não encontrado ou desativado.');
    }
    return { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil };
  }

  async alterarSenha(usuarioId: number, senhaAtual: string, novaSenha: string): Promise<void> {
    const usuario = await this.usuarios.buscarPorIdComSenha(usuarioId);
    if (!usuario) throw new NaoAutenticadoError();
    if (!(await this.hasher.comparar(senhaAtual, usuario.senhaHash))) {
      throw new ValidacaoError('A senha atual está incorreta.');
    }
    if (senhaAtual === novaSenha) {
      throw new ValidacaoError('A nova senha precisa ser diferente da atual.');
    }
    await this.usuarios.atualizarSenha(usuarioId, await this.hasher.gerarHash(novaSenha));
  }
}
