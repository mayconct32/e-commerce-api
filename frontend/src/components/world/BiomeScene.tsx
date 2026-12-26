import { memo, useId, type ComponentType, type CSSProperties } from 'react';
import type { BiomeId, SkyState } from '../../world/world';
import { SkyLayer } from './sceneKit';
import { ForestBiome } from './biomes/ForestBiome';
import { CorruptionBiome } from './biomes/CorruptionBiome';
import { CrimsonBiome } from './biomes/CrimsonBiome';
import { HallowBiome } from './biomes/HallowBiome';
import { JungleBiome } from './biomes/JungleBiome';
import { DesertBiome } from './biomes/DesertBiome';
import { SnowBiome } from './biomes/SnowBiome';
import { OceanBiome } from './biomes/OceanBiome';
import { CavernsBiome } from './biomes/CavernsBiome';

const TERRAINS: Record<BiomeId, ComponentType> = {
  forest: memo(ForestBiome),
  corruption: memo(CorruptionBiome),
  crimson: memo(CrimsonBiome),
  hallow: memo(HallowBiome),
  jungle: memo(JungleBiome),
  desert: memo(DesertBiome),
  snow: memo(SnowBiome),
  ocean: memo(OceanBiome),
  caverns: memo(CavernsBiome),
};

interface BiomeSceneProps {
  biome: BiomeId;
  sky: SkyState;
  /** Oculta sol/lua do SVG (a home usa um astro HTML arrastável). */
  hideAstro?: boolean;
  className?: string;
  preserveAspectRatio?: string;
}

export function BiomeScene({
  biome,
  sky,
  hideAstro = false,
  className,
  preserveAspectRatio = 'xMidYMax slice',
}: BiomeSceneProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const Terrain = TERRAINS[biome];
  const isCaverns = biome === 'caverns';
  const terrainStyle: CSSProperties = {
    filter: isCaverns
      ? `brightness(${(0.93 + sky.daylight * 0.07).toFixed(3)})`
      : `brightness(${(0.7 + sky.daylight * 0.3).toFixed(3)}) saturate(${(
          0.82 +
          sky.daylight * 0.18
        ).toFixed(3)})`,
  };

  return (
    <svg
      className={`biome-scene biome-scene--${biome}${className ? ` ${className}` : ''}`}
      viewBox="0 0 960 420"
      preserveAspectRatio={preserveAspectRatio}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      data-biome={biome}
      data-phase={sky.phase}
    >
      {!isCaverns && <SkyLayer sky={sky} biome={biome} hideAstro={hideAstro} uid={uid} />}
      <g className="world-terrain" style={terrainStyle}>
        <Terrain />
      </g>
    </svg>
  );
}
