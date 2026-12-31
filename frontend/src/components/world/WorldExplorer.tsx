import type { Product } from '../../api/types';
import { BiomeExplorer } from './BiomeExplorer';
import { CreatureRoster } from './CreatureRoster';
import { NpcRoster } from './NpcRoster';

interface WorldExplorerProps {
  products: Product[];
  ready: boolean;
}

/**
 * Conteúdo pesado da gaveta do mundo. Fica em um chunk separado e só é
 * montado quando o visitante abre "Explorar o mundo de Terraria".
 */
export default function WorldExplorer({ products, ready }: WorldExplorerProps) {
  return (
    <>
      {ready && (
        <section className="section home-biomes" id="biomas" aria-labelledby="biomas-title">
          <div className="container">
            <div className="section__head">
              <div className="section__intro">
                <h2 id="biomas-title">Biomas</h2>
                <p className="section__lead">Do subsolo ao céu, cada canto do mundo.</p>
              </div>
            </div>
            <BiomeExplorer products={products} />
          </div>
        </section>
      )}

      {ready && (
        <section className="section home-npcs" id="moradores" aria-labelledby="npcs-title">
          <div className="container">
            <div className="section__head">
              <div className="section__intro">
                <h2 id="npcs-title">Moradores</h2>
                <p className="section__lead">Quem vive por aqui e ajuda no acampamento.</p>
              </div>
            </div>
            <NpcRoster />
          </div>
        </section>
      )}

      <section className="section home-creatures" id="criaturas" aria-labelledby="creatures-title">
        <div className="container">
          <div className="section__head">
            <div className="section__intro">
              <h2 id="creatures-title">Criaturas</h2>
              <p className="section__lead">Bichos, monstros e chefes que aparecem pelo caminho.</p>
            </div>
          </div>
          <CreatureRoster />
        </div>
      </section>
    </>
  );
}
