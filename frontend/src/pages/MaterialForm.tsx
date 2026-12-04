import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Categoria, Fornecedor, Material, Pagina, UnidadeMedida } from '../api/tipos';
import { Alerta, CabecalhoPagina, Campo, Carregando } from '../components/ui';
import { useFormulario } from '../hooks/useFormulario';
import { useRecurso } from '../hooks/useRecurso';
import { esquemaMaterial } from '../utils/esquemas';
import { UNIDADES } from '../utils/formatar';

const VAZIO = {
  nome: '',
  cor: '',
  descricao: '',
  unidade: 'METRO' as UnidadeMedida,
  categoriaId: '',
  estoqueMinimo: '0',
  custoUnitario: '0',
  quantidadeInicial: '',
  fornecedorIds: [] as number[],
};

const numeroParaTexto = (n: number) => String(n).replace('.', ',');

/** Cadastro e edição de material (somente administrador). */
export function MaterialForm() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navegar = useNavigate();
  const material = useRecurso<Material>(editando ? `/materiais/${id}` : null);
  const categorias = useRecurso<Pagina<Categoria>>('/categorias', { porPagina: 100 });
  const fornecedores = useRecurso<Pagina<Fornecedor>>('/fornecedores', { porPagina: 100 });
  const form = useFormulario(esquemaMaterial, VAZIO);
  const { redefinir } = form;

  // ao editar, preenche o formulário com os dados atuais
  const m = material.dados;
  useEffect(() => {
    if (!m) return;
    redefinir({
      nome: m.nome,
      cor: m.cor ?? '',
      descricao: m.descricao ?? '',
      unidade: m.unidade,
      categoriaId: String(m.categoriaId),
      estoqueMinimo: numeroParaTexto(m.estoqueMinimo),
      custoUnitario: numeroParaTexto(m.custoUnitario),
      quantidadeInicial: '',
      fornecedorIds: m.fornecedores.map((f) => f.id),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m]);

  if (editando && material.carregando) return <Carregando />;

  const { valores, erros, alterar } = form;

  function alternarFornecedor(fid: number) {
    alterar(
      'fornecedorIds',
      valores.fornecedorIds.includes(fid)
        ? valores.fornecedorIds.filter((x) => x !== fid)
        : [...valores.fornecedorIds, fid],
    );
  }

  return (
    <>
      <CabecalhoPagina titulo={editando ? 'Editar material' : 'Novo material'} />
      <form
        noValidate
        className="cartao formulario"
        onSubmit={(e) => {
          e.preventDefault();
          form.enviar(async (dados) => {
            if (editando) {
              const { quantidadeInicial: _q, ...resto } = dados;
              await api.put(`/materiais/${id}`, resto);
              navegar(`/materiais/${id}`);
            } else {
              const novo = await api.post<Material>('/materiais', dados);
              navegar(`/materiais/${novo.id}`);
            }
          });
        }}
      >
        <Alerta>{erros.geral ?? material.erro}</Alerta>
        <div className="grade-2">
          <Campo rotulo="Nome" erro={erros.nome} obrigatorio>
            <input
              value={valores.nome}
              onChange={(e) => alterar('nome', e.target.value)}
              placeholder="Ex.: Tricoline lisa"
            />
          </Campo>
          <Campo rotulo="Cor" erro={erros.cor}>
            <input
              value={valores.cor}
              onChange={(e) => alterar('cor', e.target.value)}
              placeholder="Ex.: Azul marinho"
            />
          </Campo>
          <Campo rotulo="Categoria" erro={erros.categoriaId} obrigatorio>
            <select
              value={valores.categoriaId}
              onChange={(e) => alterar('categoriaId', e.target.value)}
            >
              <option value="">Selecione</option>
              {categorias.dados?.itens.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Unidade de medida" erro={erros.unidade} obrigatorio>
            <select
              value={valores.unidade}
              onChange={(e) => alterar('unidade', e.target.value as UnidadeMedida)}
            >
              {(Object.keys(UNIDADES) as UnidadeMedida[]).map((u) => (
                <option key={u} value={u}>
                  {UNIDADES[u].nome}
                </option>
              ))}
            </select>
          </Campo>
          <Campo
            rotulo="Estoque mínimo"
            erro={erros.estoqueMinimo}
            dica="Abaixo disso, o sistema avisa para comprar."
            obrigatorio
          >
            <input
              inputMode="decimal"
              value={valores.estoqueMinimo}
              onChange={(e) => alterar('estoqueMinimo', e.target.value)}
            />
          </Campo>
          <Campo rotulo="Custo por unidade (R$)" erro={erros.custoUnitario} obrigatorio>
            <input
              inputMode="decimal"
              value={valores.custoUnitario}
              onChange={(e) => alterar('custoUnitario', e.target.value)}
            />
          </Campo>
          {!editando && (
            <Campo
              rotulo="Quantidade que já tem"
              erro={erros.quantidadeInicial}
              dica="Opcional. Entra no histórico como “Estoque inicial”."
            >
              <input
                inputMode="decimal"
                value={valores.quantidadeInicial}
                onChange={(e) => alterar('quantidadeInicial', e.target.value)}
              />
            </Campo>
          )}
        </div>
        <Campo rotulo="Descrição" erro={erros.descricao}>
          <textarea
            rows={2}
            value={valores.descricao}
            onChange={(e) => alterar('descricao', e.target.value)}
          />
        </Campo>
        <fieldset className="grupo-checkbox">
          <legend>Fornecedores</legend>
          {fornecedores.dados?.itens.length === 0 && (
            <small className="texto-suave">Nenhum fornecedor cadastrado.</small>
          )}
          {fornecedores.dados?.itens.map((f) => (
            <label key={f.id} className="checkbox">
              <input
                type="checkbox"
                checked={valores.fornecedorIds.includes(f.id)}
                onChange={() => alternarFornecedor(f.id)}
              />
              {f.nome}
            </label>
          ))}
        </fieldset>
        <div className="botoes">
          <button type="button" className="botao botao--secundario" onClick={() => navegar(-1)}>
            Cancelar
          </button>
          <button type="submit" className="botao" disabled={form.enviando}>
            {form.enviando ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </>
  );
}
