import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import type { Perfil } from '../api/tipos';
import { useAuth } from '../hooks/useAuth';
import { PERFIS } from '../utils/formatar';
import { LimiteDeErro } from './LimiteDeErro';
import { Carregando } from './ui';

const LINKS: { para: string; texto: string; perfis?: Perfil[] }[] = [
  { para: '/painel', texto: 'Painel' },
  { para: '/materiais', texto: 'Materiais' },
  { para: '/movimentacoes', texto: 'Movimentações' },
  { para: '/produtos', texto: 'Produtos' },
  { para: '/encomendas', texto: 'Encomendas' },
  { para: '/categorias', texto: 'Categorias' },
  { para: '/fornecedores', texto: 'Fornecedores' },
  { para: '/relatorios', texto: 'Relatórios', perfis: ['ADMIN'] },
  { para: '/usuarios', texto: 'Usuários', perfis: ['ADMIN'] },
];

/** Estrutura da área interna: menu lateral (vira menu "hambúrguer" no celular). */
export function Layout() {
  const { usuario, sair, temPerfil } = useAuth();
  const [menuAberto, setMenuAberto] = useState(false);
  const { pathname } = useLocation();
  const fechar = () => setMenuAberto(false);

  return (
    <div className="app">
      <header className="topo">
        <button
          type="button"
          className="topo__menu"
          aria-label="Abrir menu"
          aria-expanded={menuAberto}
          onClick={() => setMenuAberto((a) => !a)}
        >
          ☰
        </button>
        <Link to="/painel" className="topo__marca">
          <span aria-hidden="true">🧵</span> Ateliê · Estoque
        </Link>
        <div className="topo__usuario">
          <Link to="/minha-conta" title="Minha conta">
            {usuario?.nome} <small>({usuario && PERFIS[usuario.perfil]})</small>
          </Link>
          <button type="button" className="botao botao--secundario botao--pequeno" onClick={sair}>
            Sair
          </button>
        </div>
      </header>

      <nav className={`menu ${menuAberto ? 'menu--aberto' : ''}`} aria-label="Menu principal">
        {LINKS.filter((l) => !l.perfis || temPerfil(...l.perfis)).map((l) => (
          <NavLink key={l.para} to={l.para} onClick={fechar}>
            {l.texto}
          </NavLink>
        ))}
        <NavLink to="/minha-conta" onClick={fechar}>
          Minha conta
        </NavLink>
        <NavLink to="/ajuda" onClick={fechar}>
          Ajuda
        </NavLink>
        <a href="/" target="_blank" rel="noreferrer">
          Ver página pública ↗
        </a>
      </nav>

      <main className="conteudo">
        {/* a chave faz o erro sumir ao trocar de página pelo menu */}
        <LimiteDeErro key={pathname}>
          <Suspense fallback={<Carregando />}>
            <Outlet />
          </Suspense>
        </LimiteDeErro>
      </main>
    </div>
  );
}
