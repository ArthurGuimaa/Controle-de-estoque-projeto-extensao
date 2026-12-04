import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Material, Produto, UnidadeMedida } from '../api/tipos';
import { SeletorMaterial } from '../components/SeletorMaterial';
import { Alerta, CabecalhoPagina, Campo, Carregando } from '../components/ui';
import { useFormulario } from '../hooks/useFormulario';
import { useRecurso } from '../hooks/useRecurso';
import { esquemaProduto } from '../utils/esquemas';
import { UNIDADES } from '../utils/formatar';

interface ItemTela {
  materialId: number;
  nome: string;
  unidade: UnidadeMedida;
  quantidade: string;
}

const VAZIO = {
  nome: '',
  descricao: '',
  preco: '',
  imagemUrl: '',
  visivelPublico: true,
  materiais: [] as ItemTela[],
};

export function ProdutoForm() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navegar = useNavigate();
  const produto = useRecurso<Produto>(editando ? `/produtos/${id}` : null);
  const form = useFormulario(esquemaProduto, VAZIO);
  const { redefinir } = form;
  const [materialEscolhido, setMaterialEscolhido] = useState<Material | null>(null);

  const p = produto.dados;
  useEffect(() => {
    if (!p) return;
    redefinir({
      nome: p.nome,
      descricao: p.descricao ?? '',
      preco: p.preco === null ? '' : String(p.preco).replace('.', ','),
      imagemUrl: p.imagemUrl ?? '',
      visivelPublico: p.visivelPublico,
      materiais: p.materiais.map((m) => ({
        ...m,
        quantidade: String(m.quantidade).replace('.', ','),
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p]);

  if (editando && produto.carregando) return <Carregando />;
  const { valores, erros, alterar } = form;

  function adicionarMaterial() {
    if (!materialEscolhido) return;
    alterar('materiais', [
      ...valores.materiais,
      {
        materialId: materialEscolhido.id,
        nome: materialEscolhido.nome,
        unidade: materialEscolhido.unidade,
        quantidade: '1',
      },
    ]);
    setMaterialEscolhido(null);
  }

  function alterarItem(indice: number, quantidade: string) {
    alterar(
      'materiais',
      valores.materiais.map((item, i) => (i === indice ? { ...item, quantidade } : item)),
    );
  }

  return (
    <>
      <CabecalhoPagina titulo={editando ? 'Editar produto' : 'Novo produto'} />
      <form
        noValidate
        className="cartao formulario"
        onSubmit={(e) => {
          e.preventDefault();
          form.enviar(async (dados) => {
            if (editando) await api.put(`/produtos/${id}`, dados);
            else await api.post('/produtos', dados);
            navegar('/produtos');
          });
        }}
      >
        <Alerta>{erros.geral ?? produto.erro}</Alerta>
        <div className="grade-2">
          <Campo rotulo="Nome" erro={erros.nome} obrigatorio>
            <input
              value={valores.nome}
              onChange={(e) => alterar('nome', e.target.value)}
              placeholder="Ex.: Vestido midi"
            />
          </Campo>
          <Campo rotulo="Preço (R$)" erro={erros.preco} dica="Deixe vazio para “sob orçamento”.">
            <input
              inputMode="decimal"
              value={valores.preco}
              onChange={(e) => alterar('preco', e.target.value)}
            />
          </Campo>
        </div>
        <Campo rotulo="Descrição" erro={erros.descricao}>
          <textarea
            rows={3}
            value={valores.descricao}
            onChange={(e) => alterar('descricao', e.target.value)}
          />
        </Campo>
        <Campo
          rotulo="Endereço de uma foto (opcional)"
          erro={erros.imagemUrl}
          dica="Ex.: link de uma imagem já publicada (https://...)."
        >
          <input
            type="url"
            value={valores.imagemUrl}
            onChange={(e) => alterar('imagemUrl', e.target.value)}
          />
        </Campo>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={valores.visivelPublico}
            onChange={(e) => alterar('visivelPublico', e.target.checked)}
          />
          Mostrar na página pública do ateliê
        </label>

        <fieldset className="ficha">
          <legend>Ficha técnica — materiais usados em UMA peça</legend>
          {erros.materiais && <small className="campo__erro">{erros.materiais}</small>}
          {valores.materiais.map((item, i) => (
            <div key={item.materialId} className="ficha__item">
              <span>{item.nome}</span>
              <input
                inputMode="decimal"
                aria-label={`Quantidade de ${item.nome}`}
                value={item.quantidade}
                onChange={(e) => alterarItem(i, e.target.value)}
              />
              <span className="texto-suave">{UNIDADES[item.unidade].sigla}</span>
              <button
                type="button"
                className="botao-icone"
                aria-label={`Remover ${item.nome}`}
                onClick={() =>
                  alterar(
                    'materiais',
                    valores.materiais.filter((_, j) => j !== i),
                  )
                }
              >
                ×
              </button>
            </div>
          ))}
          <div className="ficha__adicionar">
            <SeletorMaterial
              valor={materialEscolhido}
              aoEscolher={setMaterialEscolhido}
              ignorarIds={valores.materiais.map((m) => m.materialId)}
            />
            <button
              type="button"
              className="botao botao--secundario"
              disabled={!materialEscolhido}
              onClick={adicionarMaterial}
            >
              Adicionar à ficha
            </button>
          </div>
        </fieldset>

        <div className="botoes">
          <button
            type="button"
            className="botao botao--secundario"
            onClick={() => navegar('/produtos')}
          >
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
