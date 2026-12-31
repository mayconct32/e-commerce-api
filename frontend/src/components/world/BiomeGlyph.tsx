import type { BiomeId } from '../../world/world';

/** Blocos e itens oficiais de Terraria usados como ícone de cada bioma. */
const BIOME_GLYPHS: Record<BiomeId, string> = {
  forest: '/terraria/blocks/grass.png',
  corruption: '/terraria/blocks/ebonstone.png',
  crimson: '/terraria/blocks/crimstone.png',
  hallow: '/terraria/blocks/pearlstone.png',
  jungle: '/terraria/blocks/jungle-spores.png',
  desert: '/terraria/blocks/sand.png',
  snow: '/terraria/blocks/snow.png',
  ocean: '/terraria/items/seashell.png',
  caverns: '/terraria/blocks/stone.png',
};

export function BiomeGlyph({ biome, className }: { biome: BiomeId; className?: string }) {
  return (
    <img
      className={`biome-glyph biome-glyph--${biome}${className ? ` ${className}` : ''}`}
      src={BIOME_GLYPHS[biome]}
      alt=""
      loading="lazy"
      decoding="async"
      width={18}
      height={18}
      draggable={false}
      aria-hidden="true"
    />
  );
}
