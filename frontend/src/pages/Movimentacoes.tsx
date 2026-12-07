import { useState } from 'react';
import type { Material, Movimentacao, TipoMovimentacao } from '../api/tipos';
import { FormMovimentacao } from '../components/FormMovimentacao';
import { SeletorMaterial } from '../components/SeletorMaterial';
import { TabelaMovimentacoes } from '../components/TabelaMovimentacoes';
import {
  Alerta,
  CabecalhoPagina,
  CampoBusca,
  EsqueletoLista,
  Modal,
  Paginacao,
} from '../components/ui';
import { useListaPaginada } from '../hooks/useListaPaginada';
import { TIPOS_MOVIMENTACAO } from '../utils/formatar';

export function Movimentacoes() {
  const [tipo, setTipo] = useState<TipoMovimentacao | ''>('');
  const [registrando, setRegistrando] = useState(false);
  const [material, setMaterial] = useState<Material | null>(null);
  const lista = useListaPaginada<Movimentacao>('/movimentacoes', { tipo: tipo || undefined });

  return (
    <>
      <CabecalhoPagina titulo="Movimentações">
        <button type="button" className="botao" onClick={() => setRegistrando(true)}>
          + Registrar
        </button>
      </CabecalhoPagina>
      <div className="filtros">
        <CampoBusca
          valor={lista.busca}
          aoMudar={lista.setBusca}
          placeholder="Buscar por material ou motivo"
        />
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoMovimentacao | '')}
          aria-label="Tipo"
        >
          <option value="">Todos os tipos</option>
          {(Object.keys(TIPOS_MOVIMENTACAO) as TipoMovimentacao[]).map((t) => (
            <option key={t} value={t}>
              {TIPOS_MOVIMENTACAO[t]}
            </option>
          ))}
        </select>
      </div>
      <Alerta>{lista.erro}</Alerta>
      {lista.carregando && lista.itens.length === 0 ? (
        <EsqueletoLista />
      ) : (
        <TabelaMovimentacoes itens={lista.itens} atualizando={lista.carregando} />
      )}
      <Paginacao
        pagina={lista.pagina}
        totalPaginas={lista.totalPaginas}
        total={lista.total}
        aoMudar={lista.setPagina}
      />

      {registrando && (
        <Modal titulo="Registrar movimentação" aoFechar={() => setRegistrando(false)}>
          <SeletorMaterial valor={material} aoEscolher={setMaterial} />
          <FormMovimentacao
            key={material?.id ?? 0}
            material={material}
            aoSalvar={() => {
              setRegistrando(false);
              setMaterial(null);
              lista.recarregar();
            }}
          />
        </Modal>
      )}
    </>
  );
}
