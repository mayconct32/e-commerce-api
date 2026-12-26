import { useId, useState } from 'react';
import {
  REFERENCE_ITEMS,
  REFERENCE_RARITY_LABEL,
  ReferenceItemSprite,
  type ReferenceItemId,
} from '../art/ReferenceItemSprite';

function ChestIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`vault-chest${open ? ' vault-chest--open' : ''}`}
      viewBox="0 0 32 28"
      width="38"
      height="34"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <rect x={2} y={12} width={28} height={14} fill="#1c110b" />
      <rect x={4} y={14} width={24} height={10} fill="#85552f" />
      <rect x={6} y={16} width={20} height={3} fill="#a56d3f" />
      <rect x={4} y={14} width={4} height={10} fill="#e0aa35" />
      <rect x={24} y={14} width={4} height={10} fill="#e0aa35" />
      <rect x={14} y={17} width={4} height={5} fill="#ffe08a" />
      <g transform={open ? 'rotate(-22 4 13)' : undefined}>
        <rect x={2} y={5} width={28} height={9} fill="#1c110b" />
        <rect x={4} y={7} width={24} height={5} fill={open ? '#9d6a3e' : '#8a5a33'} />
        <rect x={4} y={7} width={4} height={5} fill="#e0aa35" />
        <rect x={24} y={7} width={4} height={5} fill="#e0aa35" />
        <rect x={14} y={10} width={4} height={4} fill="#ffe08a" />
      </g>
      {open && (
        <g className="vault-chest__glow">
          <rect x={8} y={11} width={16} height={2} fill="#ffe08a" opacity={0.65} />
          <rect x={11} y={8} width={3} height={3} fill="#9fe8ff" opacity={0.85} />
          <rect x={18} y={7} width={2} height={4} fill="#f4a7dd" opacity={0.8} />
        </g>
      )}
    </svg>
  );
}

export function ReferenceInventory() {
  const [selectedId, setSelectedId] = useState<ReferenceItemId>('nightsEdge');
  const [chestOpen, setChestOpen] = useState(true);
  const gridId = useId();
  const selected = REFERENCE_ITEMS.find((item) => item.id === selectedId) ?? REFERENCE_ITEMS[0]!;

  return (
    <div className="reference-vault">
      <div className="reference-vault__bar">
        <button
          type="button"
          className="reference-vault__toggle"
          aria-expanded={chestOpen}
          aria-controls={gridId}
          onClick={() => setChestOpen((current) => !current)}
        >
          <ChestIcon open={chestOpen} />
          <span>
            <strong>{chestOpen ? 'Fechar o baú de referências' : 'Abrir o baú de referências'}</strong>
            <small>{chestOpen ? 'Clique para guardar as relíquias' : 'Clique para espiar o conteúdo'}</small>
          </span>
        </button>
        <p className="reference-vault__notice">
          <strong>Não está à venda.</strong> Esta prateleira é uma homenagem visual com sprites
          originais inspirados em itens clássicos de Terraria. Nenhum item daqui tem preço,
          estoque ou relação com a API do catálogo.
        </p>
      </div>

      <div id={gridId} className="reference-vault__content" hidden={!chestOpen}>
        {chestOpen && (
          <>
            <div
              className="reference-grid"
              role="group"
              aria-label="Relíquias decorativas de referência"
            >
              {REFERENCE_ITEMS.map((item, index) => {
                const active = item.id === selected.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`reference-slot reference-slot--${item.rarity}${
                      active ? ' reference-slot--selected' : ''
                    }`}
                    aria-pressed={active}
                    aria-label={`Examinar ${item.name} (${item.originalName}) — relíquia decorativa`}
                    data-col7={index % 7}
                    data-col5={index % 5}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <span className="reference-slot__num" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <ReferenceItemSprite id={item.id} className="reference-slot__art" />
                    <span className="reference-slot__tooltip" aria-hidden="true">
                      <strong>{item.name}</strong>
                      <span>{item.originalName}</span>
                      <small>
                        {REFERENCE_RARITY_LABEL[item.rarity]} · decorativo
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>

            <aside
              className={`reference-inspector reference-inspector--${selected.rarity}`}
              aria-live="polite"
              aria-label="Item decorativo selecionado"
            >
              <div className="reference-inspector__frame">
                <span className="reference-inspector__rarity">
                  {REFERENCE_RARITY_LABEL[selected.rarity]}
                </span>
                <ReferenceItemSprite id={selected.id} className="reference-inspector__art" />
                <span className="reference-inspector__slot-label" aria-hidden="true">
                  Slot demonstrativo
                </span>
              </div>
              <div className="reference-inspector__text">
                <p className="eyebrow">Relíquia de referência</p>
                <h3>{selected.name}</h3>
                <p className="reference-inspector__original">{selected.originalName}</p>
                <p className="reference-inspector__kind">{selected.kind}</p>
                <p className="reference-inspector__description">{selected.description}</p>
                <p className="reference-inspector__note">
                  Raridade e descrição são apenas ilustrativas. Para comprar algo de verdade,
                  volte ao catálogo do empório.
                </p>
              </div>
            </aside>
          </>
        )}
      </div>
    </div>
  );
}
