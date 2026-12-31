import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../api/types';
import {
  BIOME_ORDER,
  BIOMES,
  NPCS,
  countProductsWithoutBiome,
  groupProductsByBiome,
  type BiomeId,
  type NpcId,
} from '../../world/world';
import { useMusic } from '../../music/MusicContext';
import { useWorld } from '../../world/WorldContext';
import { formatBRL } from '../../utils/format';
import { ProductArt } from '../art/ProductArt';
import { CreatureSprite } from '../art/CreatureSprite';
import { NpcSprite } from '../art/NpcSprite';
import { Icon } from '../ui/Icon';
import { BiomeGlyph } from './BiomeGlyph';
import { BiomeScene } from './BiomeScene';

interface BiomeExplorerProps {
  products: Product[];
}

export function BiomeExplorer({ products }: BiomeExplorerProps) {
  const { sky } = useWorld();
  const { isPlaying: musicPlaying, playBiome } = useMusic();
  const [activeBiome, setActiveBiome] = useState<BiomeId>('forest');
  const [selectedNpc, setSelectedNpc] = useState<NpcId>('merchant');

  function handleBiomeSelect(id: BiomeId) {
    setActiveBiome(id);
    setSelectedNpc(BIOMES[id].residents[0]!.npc);
    if (musicPlaying) playBiome(id);
  }
  const grouped = useMemo(() => groupProductsByBiome(products), [products]);
  const withoutBiome = useMemo(() => countProductsWithoutBiome(products), [products]);
  const biome = BIOMES[activeBiome];
  const resident = biome.residents.find((item) => item.npc === selectedNpc) ?? biome.residents[0]!;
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
              onClick={() => handleBiomeSelect(id)}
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
            <div className="biome-stage__creature" aria-hidden="true">
              <CreatureSprite creature={biome.creature} />
            </div>
            <div className="biome-stage__actor" aria-hidden="true">
              <NpcSprite npc={resident.npc} />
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
                  aria-label={profile.name}
                  onClick={() => setSelectedNpc(item.npc)}
                >
                  <span className="biome-resident__portrait" aria-hidden="true">
                    <NpcSprite npc={item.npc} />
                  </span>
                  <span className="biome-resident__label">
                    <strong>{profile.name}</strong>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <aside className="biome-panel" aria-label={`Bioma ${biome.name}`}>
          <div className="biome-panel__heading">
            <h3>
              {biome.name}
              <span>{biome.originalName}</span>
            </h3>
            <BiomeGlyph biome={activeBiome} className="biome-panel__glyph" />
          </div>
          <p className="biome-panel__tagline">{biome.tagline}</p>

          <div className="biome-panel__goods">
            <div className="biome-panel__goods-head">
              <h4>Itens do bioma</h4>
              <span>
                {biomeProducts.length} {biomeProducts.length === 1 ? 'item' : 'itens'}
              </span>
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
              <p className="biome-panel__empty">Nenhum item deste bioma por enquanto.</p>
            )}
            {hiddenCount > 0 && (
              <p className="biome-panel__more">
                + {hiddenCount} {hiddenCount === 1 ? 'outro item' : 'outros itens'} neste bioma
              </p>
            )}
            {withoutBiome > 0 && (
              <p className="biome-panel__curation">
                Curadoria pela origem no Terraria. {withoutBiome}{' '}
                {withoutBiome === 1 ? 'item sem bioma fixo fica' : 'itens sem bioma fixo ficam'} no
                catálogo completo.
              </p>
            )}
            <Link to="/catalogo" className="biome-panel__link">
              Ver catálogo completo
              <Icon name="arrowRight" size={15} />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
