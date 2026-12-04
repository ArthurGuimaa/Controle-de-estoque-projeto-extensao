import type { Material, TipoMovimentacao } from '../api/tipos';
import { api } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { useFormulario } from '../hooks/useFormulario';
import { esquemaMovimentacao } from '../utils/esquemas';
import { TIPOS_MOVIMENTACAO, UNIDADES, formatarQuantidade } from '../utils/formatar';
import { Alerta, Campo } from './ui';

interface Props {
  material: Material | null;
  aoSalvar: () => void;
}

const AJUDA: Record<TipoMovimentacao, string> = {
  ENTRADA: 'Compra ou recebimento: soma ao estoque.',
  SAIDA: 'Uso do material: tira do estoque.',
  AJUSTE: 'Depois de contar a prateleira: o valor informado vira o novo saldo.',
};

/** Formulário para registrar entrada, saída ou ajuste de um material. */
export function FormMovimentacao({ material, aoSalvar }: Props) {
  const { temPerfil } = useAuth();
  const form = useFormulario(esquemaMovimentacao, {
    tipo: 'ENTRADA' as TipoMovimentacao,
    quantidade: '',
    motivo: '',
  });
  const tipos = (Object.keys(TIPOS_MOVIMENTACAO) as TipoMovimentacao[]).filter(
    (t) => t !== 'AJUSTE' || temPerfil('ADMIN'),
  );

  return (
    <form
      noValidate
      className="formulario"
      onSubmit={(e) => {
        e.preventDefault();
        if (!material) return;
        form.enviar(async (dados) => {
          await api.post('/movimentacoes', {
            ...dados,
            materialId: material.id,
            motivo: dados.motivo || undefined,
          });
          form.redefinir({ tipo: dados.tipo, quantidade: '', motivo: '' });
          aoSalvar();
        });
      }}
    >
      <Alerta>{form.erros.geral}</Alerta>
      <div className="opcoes-tipo" role="radiogroup" aria-label="Tipo de movimentação">
        {tipos.map((t) => (
          <label
            key={t}
            className={`opcao-tipo ${form.valores.tipo === t ? 'opcao-tipo--ativa' : ''}`}
          >
            <input
              type="radio"
              name="tipo"
              value={t}
              checked={form.valores.tipo === t}
              onChange={() => form.alterar('tipo', t)}
            />
            {TIPOS_MOVIMENTACAO[t]}
          </label>
        ))}
      </div>
      <small className="texto-suave">{AJUDA[form.valores.tipo]}</small>
      <Campo
        rotulo={form.valores.tipo === 'AJUSTE' ? 'Novo saldo' : 'Quantidade'}
        erro={form.erros.quantidade}
        dica={
          material
            ? `Em ${UNIDADES[material.unidade].nome.toLowerCase()}. Saldo atual: ${formatarQuantidade(material.quantidade, material.unidade)}`
            : undefined
        }
        obrigatorio
      >
        <input
          inputMode="decimal"
          value={form.valores.quantidade}
          onChange={(e) => form.alterar('quantidade', e.target.value)}
          placeholder="Ex.: 2,5"
        />
      </Campo>
      <Campo
        rotulo="Motivo / observação"
        erro={form.erros.motivo}
        obrigatorio={form.valores.tipo === 'AJUSTE'}
      >
        <input
          value={form.valores.motivo}
          onChange={(e) => form.alterar('motivo', e.target.value)}
          placeholder="Ex.: compra no armarinho, vestido da cliente..."
        />
      </Campo>
      <button type="submit" className="botao" disabled={form.enviando || !material}>
        {form.enviando ? 'Salvando...' : 'Registrar'}
      </button>
    </form>
  );
}
