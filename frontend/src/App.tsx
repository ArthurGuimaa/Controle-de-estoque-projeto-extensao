import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { LimiteDeErro } from './components/LimiteDeErro';
import { RotaProtegida } from './components/RotaProtegida';
import { Carregando } from './components/ui';
import { AuthProvider } from './contexts/AuthContext';
import { Login } from './pages/Login';
import { NaoEncontrado } from './pages/NaoEncontrado';
import { Cadastro } from './pages/publico/Cadastro';
import { LayoutPublico } from './pages/publico/LayoutPublico';
import { MeusPedidos } from './pages/publico/MeusPedidos';
import { PaginaPublica } from './pages/publico/PaginaPublica';
import { Privacidade } from './pages/publico/Privacidade';

// Telas da área interna: só são baixadas quando alguém entra nelas, assim a página
// pública (aberta pelos clientes, muitas vezes no celular) carrega mais rápido.
const Ajuda = lazy(() => import('./pages/Ajuda').then((m) => ({ default: m.Ajuda })));
const Categorias = lazy(() =>
  import('./pages/Categorias').then((m) => ({ default: m.Categorias })),
);
const Encomendas = lazy(() =>
  import('./pages/Encomendas').then((m) => ({ default: m.Encomendas })),
);
const Fornecedores = lazy(() =>
  import('./pages/Fornecedores').then((m) => ({ default: m.Fornecedores })),
);
const MaterialDetalhe = lazy(() =>
  import('./pages/MaterialDetalhe').then((m) => ({ default: m.MaterialDetalhe })),
);
const MaterialForm = lazy(() =>
  import('./pages/MaterialForm').then((m) => ({ default: m.MaterialForm })),
);
const Materiais = lazy(() => import('./pages/Materiais').then((m) => ({ default: m.Materiais })));
const MinhaConta = lazy(() =>
  import('./pages/MinhaConta').then((m) => ({ default: m.MinhaConta })),
);
const Movimentacoes = lazy(() =>
  import('./pages/Movimentacoes').then((m) => ({ default: m.Movimentacoes })),
);
const Painel = lazy(() => import('./pages/Painel').then((m) => ({ default: m.Painel })));
const ProdutoForm = lazy(() =>
  import('./pages/ProdutoForm').then((m) => ({ default: m.ProdutoForm })),
);
const Produtos = lazy(() => import('./pages/Produtos').then((m) => ({ default: m.Produtos })));
const Relatorios = lazy(() =>
  import('./pages/Relatorios').then((m) => ({ default: m.Relatorios })),
);
const Usuarios = lazy(() => import('./pages/Usuarios').then((m) => ({ default: m.Usuarios })));

const somenteAdmin = (elemento: React.ReactNode) => (
  <RotaProtegida perfis={['ADMIN']}>{elemento}</RotaProtegida>
);

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <LimiteDeErro>
          <Suspense fallback={<Carregando />}>
            <Routes>
              {/* vitrine: aberta a todos; pedidos exigem a conta de cliente */}
              <Route element={<LayoutPublico />}>
                <Route path="/" element={<PaginaPublica />} />
                <Route path="/privacidade" element={<Privacidade />} />
                <Route path="/cadastro" element={<Cadastro />} />
                <Route
                  path="/meus-pedidos"
                  element={
                    <RotaProtegida perfis={['CLIENTE']} seNegado="/painel">
                      <MeusPedidos />
                    </RotaProtegida>
                  }
                />
                {/* dados da conta e troca de senha do cliente (a equipe usa /minha-conta) */}
                <Route
                  path="/conta"
                  element={
                    <RotaProtegida perfis={['CLIENTE']} seNegado="/minha-conta">
                      <MinhaConta />
                    </RotaProtegida>
                  }
                />
              </Route>
              <Route path="/login" element={<Login />} />

              {/* área interna: só a equipe do ateliê (clientes voltam para a vitrine) */}
              <Route
                element={
                  <RotaProtegida perfis={['ADMIN', 'OPERADOR']} seNegado="/">
                    <Layout />
                  </RotaProtegida>
                }
              >
                <Route path="/painel" element={<Painel />} />
                <Route path="/materiais" element={<Materiais />} />
                <Route path="/materiais/novo" element={somenteAdmin(<MaterialForm />)} />
                <Route path="/materiais/:id" element={<MaterialDetalhe />} />
                <Route path="/materiais/:id/editar" element={somenteAdmin(<MaterialForm />)} />
                <Route path="/movimentacoes" element={<Movimentacoes />} />
                <Route path="/produtos" element={<Produtos />} />
                <Route path="/produtos/novo" element={somenteAdmin(<ProdutoForm />)} />
                <Route path="/produtos/:id/editar" element={somenteAdmin(<ProdutoForm />)} />
                <Route path="/encomendas" element={<Encomendas />} />
                <Route path="/categorias" element={<Categorias />} />
                <Route path="/fornecedores" element={<Fornecedores />} />
                <Route path="/relatorios" element={somenteAdmin(<Relatorios />)} />
                <Route path="/usuarios" element={somenteAdmin(<Usuarios />)} />
                <Route path="/minha-conta" element={<MinhaConta />} />
                <Route path="/ajuda" element={<Ajuda />} />
                <Route path="/admin" element={<Navigate to="/painel" replace />} />
                <Route path="*" element={<NaoEncontrado />} />
              </Route>
            </Routes>
          </Suspense>
        </LimiteDeErro>
      </BrowserRouter>
    </AuthProvider>
  );
}
