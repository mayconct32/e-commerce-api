import type { CSSProperties } from 'react';
import type { BiomeId, SkyState } from '../../world/world';

interface BiomeSceneProps {
  biome: BiomeId;
  sky: SkyState;
  /** Mantido por compatibilidade: os astros foram removidos da cena. */
  hideAstro?: boolean;
  className?: string;
  /** Mantido por compatibilidade com o componente SVG anterior. */
  preserveAspectRatio?: string;
}

/**
 * Cena de bioma com fundos oficiais de Terraria. O horário do mundo apenas
 * escurece ou ilumina a arte, sem desenhar sol ou lua.
 */
export function BiomeScene({ biome, sky, className }: BiomeSceneProps) {
  const nightOpacity = Math.max(0, Math.min(0.72, (1 - sky.daylight) * 0.78));
  const style = {
    '--scene-night': nightOpacity.toFixed(3),
    '--scene-light': sky.daylight.toFixed(3),
  } as CSSProperties;

  return (
    <div
      className={`biome-scene biome-scene--${biome}${className ? ` ${className}` : ''}`}
      data-biome={biome}
      data-phase={sky.phase}
      style={style}
      aria-hidden="true"
    >
      <div className="biome-scene__art" />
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
