import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../api/types';
import {
  BIOME_ORDER,
  BIOMES,
  NPCS,
  groupProductsByBiome,
  type BiomeId,
  type NpcId,
} from '../../world/world';
import { useWorld } from '../../world/WorldContext';
import { formatBRL } from '../../utils/format';
import { ProductArt } from '../art/ProductArt';
import { NpcSprite } from '../art/NpcSprite';
import { Icon } from '../ui/Icon';
import { BiomeGlyph } from './BiomeGlyph';
import { BiomeScene } from './BiomeScene';

interface BiomeExplorerProps {
  products: Product[];
}

export function BiomeExplorer({ products }: BiomeExplorerProps) {
  const { sky } = useWorld();
  const [activeBiome, setActiveBiome] = useState<BiomeId>('forest');
  const [selectedNpc, setSelectedNpc] = useState<NpcId>('merchant');
  const grouped = useMemo(() => groupProductsByBiome(products), [products]);
  const biome = BIOMES[activeBiome];
  const resident = biome.residents.find((item) => item.npc === selectedNpc) ?? biome.residents[0]!;
  const npc = NPCS[resident.npc];
  const biomeProducts = grouped[activeBiome];
  const preview = biomeProducts.slice(0, 3);
  const hiddenCount = Math.max(0, biomeProducts.length - preview.length);
  const biomeStyle = {
    '--biome-accent': biome.accent,
    '--biome-accent-dark': biome.accentDark,
  } as CSSProperties;

  return (
    <div className="biome-explorer" style={biomeStyle} data-biome={activeBiome}>
      <div className="biome-explorer__tabs" role="group" aria-label="Escolher bioma para explorar">
        {BIOME_ORDER.map((id) => {
          const item = BIOMES[id];
          const active = id === activeBiome;
          return (
            <button
              key={id}
              type="button"
              className={`biome-tab${active ? ' biome-tab--active' : ''}`}
              aria-pressed={active}
              onClick={() => setActiveBiome(id)}
            >
              <BiomeGlyph biome={id} className="biome-tab__glyph" />
              <span className="biome-tab__label">{item.name}</span>
            </button>
          );
        })}
      </div>

      <div className="biome-explorer__body">
        <div className="biome-stage">
          <div className="biome-stage__scene">
            <BiomeScene biome={activeBiome} sky={sky} />
            <div className="biome-stage__badge" aria-hidden="true">
              <Icon name={sky.phase === 'night' ? 'moon' : 'sun'} size={14} />
              <span>
                {sky.phaseLabel} · {sky.timeLabel}
              </span>
            </div>
          </div>

          <div className="biome-dialogue" aria-live="polite">
            <div className="biome-dialogue__portrait" aria-hidden="true">
              <NpcSprite npc={resident.npc} />
            </div>
            <div className="biome-dialogue__text">
              <p className="biome-dialogue__name">
                {npc.name}
                <span>{npc.originalName}</span>
              </p>
              <p className="biome-dialogue__quote">“{resident.line}”</p>
            </div>
          </div>

          <div className="biome-residents" role="group" aria-label={`Moradores de ${biome.name}`}>
            {biome.residents.map((item) => {
              const profile = NPCS[item.npc];
              const active = item.npc === resident.npc;
              return (
                <button
                  key={item.npc}
                  type="button"
                  className={`biome-resident${active ? ' biome-resident--active' : ''}`}
                  aria-pressed={active}
                  aria-label={`${profile.name} — ${profile.role}`}
                  onClick={() => setSelectedNpc(item.npc)}
                >
                  <span className="biome-resident__portrait" aria-hidden="true">
                    <NpcSprite npc={item.npc} />
                  </span>
                  <span className="biome-resident__label">
                    <strong>{profile.name}</strong>
                    <small>{profile.role}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <aside className="biome-panel" aria-label={`Detalhes do bioma ${biome.name}`}>
          <p className="eyebrow">Bioma em foco</p>
          <div className="biome-panel__heading">
            <h3>
              {biome.name}
              <span>{biome.originalName}</span>
            </h3>
            <BiomeGlyph biome={activeBiome} className="biome-panel__glyph" />
          </div>
          <p className="biome-panel__tagline">{biome.tagline}</p>
          <p className="biome-panel__description">{biome.description}</p>
          <p className="biome-panel__material">
            <Icon name="leaf" size={14} />
            <span>{biome.materialLabel}</span>
          </p>

          <div className="biome-panel__goods">
            <div className="biome-panel__goods-head">
              <h4>No balcão deste canto</h4>
              <span>{biomeProducts.length} {biomeProducts.length === 1 ? 'item' : 'itens'}</span>
            </div>
            {preview.length > 0 ? (
              <ul className="biome-goods">
                {preview.map((product) => (
                  <li key={product.id}>
                    <Link to={`/produto/${product.id}`} className="biome-good">
                      <span className="biome-good__slot" aria-hidden="true">
                        <ProductArt product={product} />
                      </span>
                      <span className="biome-good__name">{product.name}</span>
                      <span className="biome-good__price">{formatBRL(product.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="biome-panel__empty">
                O catálogo ainda não trouxe itens ativos para este canto do mapa. A trilha
                visual continua aberta.
              </p>
            )}
            {hiddenCount > 0 && (
              <p className="biome-panel__more">
                + {hiddenCount} {hiddenCount === 1 ? 'outro item' : 'outros itens'} no catálogo
              </p>
            )}
            <Link to="/catalogo" className="biome-panel__link">
              Ver catálogo completo
              <Icon name="arrowRight" size={15} />
            </Link>
          </div>

          <p className="biome-panel__disclaimer">
            Os biomas são uma curadoria visual local da home. A API não possui categorias: nomes,
            preços e disponibilidade vêm sempre do catálogo real.
          </p>
        </aside>
      </div>
    </div>
  );
}
