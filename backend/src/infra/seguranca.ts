import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NaoAutenticadoError } from '../domain/erros.js';
import type { Perfil, UsuarioAutenticado } from '../domain/tipos.js';

export interface IPasswordHasher {
  gerarHash(senha: string): Promise<string>;
  comparar(senha: string, hash: string): Promise<boolean>;
}

export interface ITokenService {
  gerar(usuario: UsuarioAutenticado): string;
  verificar(token: string): UsuarioAutenticado;
}

export class BcryptPasswordHasher implements IPasswordHasher {
  constructor(private readonly custo = 10) {}

  gerarHash(senha: string): Promise<string> {
    return bcrypt.hash(senha, this.custo);
  }

  comparar(senha: string, hash: string): Promise<boolean> {
    return bcrypt.compare(senha, hash);
  }
}

interface ConteudoToken {
  sub: string;
  nome: string;
  email: string;
  perfil: Perfil;
}

export class JwtTokenService implements ITokenService {
  constructor(
    private readonly segredo: string,
    private readonly expiraEm: string,
  ) {}

  gerar(usuario: UsuarioAutenticado): string {
    const conteudo: ConteudoToken = {
      sub: String(usuario.id),
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
    };
    return jwt.sign(conteudo, this.segredo, {
      expiresIn: this.expiraEm as jwt.SignOptions['expiresIn'],
    });
  }

  verificar(token: string): UsuarioAutenticado {
    try {
      const dados = jwt.verify(token, this.segredo) as ConteudoToken;
      return { id: Number(dados.sub), nome: dados.nome, email: dados.email, perfil: dados.perfil };
    } catch {
      throw new NaoAutenticadoError('Sessão expirada ou inválida. Faça login novamente.');
    }
  }
}
