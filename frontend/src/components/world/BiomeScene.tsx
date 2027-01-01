import type { CSSProperties } from 'react';
import type { BiomeId, SkyState } from '../../world/world';

const BIOME_ART: Record<Exclude<BiomeId, 'caverns'>, string> = {
  forest: '/terraria/biomes/forest.webp',
  corruption: '/terraria/biomes/corruption.png',
  crimson: '/terraria/biomes/crimson.png',
  hallow: '/terraria/biomes/hallow.png',
  jungle: '/terraria/biomes/jungle.png',
  desert: '/terraria/biomes/desert.png',
  snow: '/terraria/biomes/snow.png',
  ocean: '/terraria/biomes/ocean.png',
};

interface BiomeSceneProps {
  biome: BiomeId;
  sky: SkyState;
  /** Mantido por compatibilidade: os astros foram removidos da cena. */
  hideAstro?: boolean;
  className?: string;
  /** Mantido por compatibilidade com o componente SVG anterior. */
  preserveAspectRatio?: string;
  /** Herói: imagem eager com prioridade alta para melhorar o LCP. */
  priority?: boolean;
}

/**
 * Cena de bioma com fundos oficiais de Terraria. O horário do mundo apenas
 * escurece ou ilumina a arte, sem desenhar sol ou lua.
 */
export function BiomeScene({ biome, sky, className, priority = false }: BiomeSceneProps) {
  const nightOpacity = Math.max(0, Math.min(0.72, (1 - sky.daylight) * 0.78));
  const style = {
    '--scene-night': nightOpacity.toFixed(3),
  } as CSSProperties;

  return (
    <div
      className={`biome-scene biome-scene--${biome}${className ? ` ${className}` : ''}`}
      data-biome={biome}
      data-phase={sky.phase}
      style={style}
      aria-hidden="true"
    >
      {biome === 'caverns' ? (
        <div className="biome-scene__art" />
      ) : (
        <img
          className="biome-scene__art"
          src={BIOME_ART[biome]}
          alt=""
          width={960}
          height={420}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          draggable={false}
        />
      )}
      <div className="biome-scene__night" />

      {biome === 'caverns' && (
        <>
          <div className="biome-scene__cavern-floor" />
          <img
            className="biome-scene__prop biome-scene__prop--torch biome-scene__prop--torch-a"
            src="/terraria/ui/torch.png"
            alt=""
      loading="lazy"
      decoding="async"
            draggable={false}
          />
          <img
            className="biome-scene__prop biome-scene__prop--torch biome-scene__prop--torch-b"
            src="/terraria/ui/torch.png"
            alt=""
      loading="lazy"
      decoding="async"
            draggable={false}
          />
          <img
            className="biome-scene__prop biome-scene__prop--chest"
            src="/terraria/ui/chest-gold.png"
            alt=""
      loading="lazy"
      decoding="async"
            draggable={false}
          />
          <img
            className="biome-scene__prop biome-scene__prop--ore"
            src="/terraria/items/demonite-ore.png"
            alt=""
      loading="lazy"
      decoding="async"
            draggable={false}
          />
          <img
            className="biome-scene__prop biome-scene__prop--crystal"
            src="/terraria/items/life-crystal.png"
            alt=""
      loading="lazy"
      decoding="async"
            draggable={false}
          />
        </>
      )}

      <div className="biome-scene__vignette" />
    </div>
  );
}
