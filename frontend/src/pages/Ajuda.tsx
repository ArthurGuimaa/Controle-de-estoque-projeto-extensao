import { Link } from 'react-router-dom';
import { CabecalhoPagina } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { PERFIS } from '../utils/formatar';

const PERMISSOES: [string, boolean, boolean][] = [
  ['Ver painel, materiais, produtos, categorias e fornecedores', true, true],
  ['Registrar entrada e saída de material', true, true],
  ['Registrar a produção de peças', true, true],
  ['Atualizar a situação das encomendas', true, true],
  ['Fazer ajuste de estoque (inventário)', true, false],
  ['Cadastrar, editar e excluir materiais, produtos, categorias e fornecedores', true, false],
  ['Ver relatórios de valor, consumo e pedidos do site', true, false],
  ['Excluir encomendas (ex.: cliente pediu para apagar os dados)', true, false],
  ['Gerenciar usuários', true, false],
];

/** Manual do usuário dentro do sistema (usado também na oficina de capacitação). */
export function Ajuda() {
  const { usuario } = useAuth();

  return (
    <div className="ajuda">
      <CabecalhoPagina titulo="Ajuda — manual do usuário">
        <button type="button" className="botao botao--secundario" onClick={() => window.print()}>
          🖨️ Imprimir
        </button>
      </CabecalhoPagina>

      <section className="cartao">
        <h2>Tarefas do dia a dia</h2>
        <ol>
          <li>
            <strong>Comprei material:</strong> <Link to="/materiais">Materiais</Link> → clique no
            material → <em>Registrar movimentação</em> → <strong>Entrada</strong>. Pode usar vírgula
            na quantidade (ex.: 2,5).
          </li>
          <li>
            <strong>Usei material numa peça avulsa:</strong> mesmo caminho, escolhendo{' '}
            <strong>Saída</strong>. O sistema não deixa tirar mais do que existe.
          </li>
          <li>
            <strong>Terminei peças de um modelo:</strong> <Link to="/produtos">Produtos</Link> →{' '}
            <em>Registrar produção</em>. Todos os materiais da ficha técnica são baixados de uma
            vez; se faltar algum, nada é baixado.
          </li>
          <li>
            <strong>Contei a prateleira e o número não bate</strong> (só Chefe): no material,
            escolha <strong>Ajuste</strong>, informe o saldo contado e o motivo.
          </li>
          <li>
            <strong>O que preciso comprar?</strong> O <Link to="/painel">Painel</Link> mostra os
            materiais em estoque baixo. Em Materiais, marque <em>Só estoque baixo</em>.
          </li>
          <li>
            <strong>Chegou um pedido pelo site:</strong> <Link to="/encomendas">Encomendas</Link> →{' '}
            <em>Atualizar</em> para mudar a situação (Recebida → Em produção → Pronta → Entregue). O
            cliente acompanha essa situação em <em>Meus pedidos</em>, entrando com a conta dele na
            vitrine.
          </li>
          <li>
            <strong>Novo modelo no catálogo</strong> (só Chefe): Produtos → <em>+ Novo produto</em>.
            Preencha nome, preço (deixe em branco para “sob orçamento”) e a ficha técnica (materiais
            de UMA peça). O modelo aparece na página pública e na lista “Modelo ou serviço” do
            formulário de pedido.
          </li>
          <li>
            <strong>Nova funcionária</strong> (só Chefe): <Link to="/usuarios">Usuários</Link> →{' '}
            <em>+ Novo usuário</em> com o perfil Operador(a) e uma senha provisória. Ela troca a
            senha em <Link to="/minha-conta">Minha conta</Link>.
          </li>
          <li>
            <strong>Funcionária saiu do ateliê</strong> (só Chefe):{' '}
            <Link to="/usuarios">Usuários</Link> → <em>Excluir</em>. Ela perde o acesso e sai da
            lista; as entradas e saídas que ela registrou continuam no histórico com o nome dela.
            Para só bloquear por um tempo, use <em>Desativar</em>.
          </li>
        </ol>
      </section>

      <section className="cartao">
        <h2>Quem pode fazer o quê</h2>
        {usuario && (
          <p className="texto-suave">
            Você entrou como <strong>{PERFIS[usuario.perfil]}</strong>.
          </p>
        )}
        <table className="tabela">
          <thead>
            <tr>
              <th>Ação</th>
              <th>Chefe</th>
              <th>Operador(a)</th>
            </tr>
          </thead>
          <tbody>
            {PERMISSOES.map(([acao, admin, operador]) => (
              <tr key={acao}>
                <td data-rotulo="Ação">{acao}</td>
                <td data-rotulo="Chefe">{admin ? '✅' : '—'}</td>
                <td data-rotulo="Operador(a)">{operador ? '✅' : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="cartao">
        <h2>Cuidados com os dados (LGPD)</h2>
        <ul>
          <li>O formulário público pede só nome e telefone, com aceite do aviso de privacidade.</li>
          <li>
            Se um cliente pedir para apagar os dados, a Chefe exclui a encomenda em Encomendas.
          </li>
          <li>Não compartilhe sua senha. Troque a senha provisória no primeiro acesso.</li>
          <li>
            Faça o backup do banco com frequência e guarde uma cópia fora do computador (pendrive ou
            nuvem).
          </li>
        </ul>
      </section>

      <section className="cartao">
        <h2>Algo deu errado?</h2>
        <ul>
          <li>
            <strong>
              “O servidor não está respondendo” ou “banco de dados não está respondendo”:
            </strong>{' '}
            o sistema não está ligado por completo. No computador do ateliê, abra a pasta do projeto
            no terminal e rode <code>npm run dev</code> (liga banco, API e site juntos).
          </li>
          <li>
            <strong>Sessão expirada:</strong> entre de novo com seu e-mail e senha.
          </li>
          <li>
            <strong>Esqueci a senha:</strong> peça à Chefe para redefinir em Usuários.
          </li>
        </ul>
      </section>
    </div>
  );
}
