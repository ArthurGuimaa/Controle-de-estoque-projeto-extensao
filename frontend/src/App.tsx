import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { RotaProtegida } from './components/RotaProtegida';
import { AuthProvider } from './contexts/AuthContext';
import { Ajuda } from './pages/Ajuda';
import { Categorias } from './pages/Categorias';
import { Encomendas } from './pages/Encomendas';
import { Fornecedores } from './pages/Fornecedores';
import { Login } from './pages/Login';
import { MaterialDetalhe } from './pages/MaterialDetalhe';
import { MaterialForm } from './pages/MaterialForm';
import { Materiais } from './pages/Materiais';
import { MinhaConta } from './pages/MinhaConta';
import { Movimentacoes } from './pages/Movimentacoes';
import { NaoEncontrado } from './pages/NaoEncontrado';
import { Painel } from './pages/Painel';
import { ProdutoForm } from './pages/ProdutoForm';
import { Produtos } from './pages/Produtos';
import { Relatorios } from './pages/Relatorios';
import { Usuarios } from './pages/Usuarios';
import { LayoutPublico } from './pages/publico/LayoutPublico';
import { PaginaPublica } from './pages/publico/PaginaPublica';
import { Privacidade } from './pages/publico/Privacidade';

const somenteAdmin = (elemento: React.ReactNode) => (
  <RotaProtegida perfis={['ADMIN']}>{elemento}</RotaProtegida>
);

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* parte pública, sem login */}
          <Route element={<LayoutPublico />}>
            <Route path="/" element={<PaginaPublica />} />
            <Route path="/privacidade" element={<Privacidade />} />
          </Route>
          <Route path="/login" element={<Login />} />

          {/* área interna, exige login */}
          <Route
            element={
              <RotaProtegida>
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
      </BrowserRouter>
    </AuthProvider>
  );
}
