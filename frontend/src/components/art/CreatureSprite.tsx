import type { CSSProperties } from 'react';
import type { CreatureId } from '../../world/creatures';

/** Sprites oficiais de animais, monstros e chefes (ver public/terraria/CREDITS.md). */
const CREATURE_IMAGES: Record<CreatureId, string> = {
  bunny: '/terraria/creatures/bunny.png',
  blueJay: '/terraria/creatures/blue-jay.png',
  squirrel: '/terraria/creatures/squirrel.png',
  frog: '/terraria/creatures/frog.png',
  penguin: '/terraria/creatures/penguin.png',
  goldfish: '/terraria/creatures/goldfish.png',
  blueSlime: '/terraria/creatures/blue-slime.png',
  zombie: '/terraria/creatures/zombie.png',
  demonEye: '/terraria/creatures/demon-eye.png',
  eaterOfSouls: '/terraria/creatures/eater-of-souls.png',
  harpy: '/terraria/creatures/harpy.png',
  mimic: '/terraria/creatures/mimic.png',
  vulture: '/terraria/creatures/vulture.png',
  crimera: '/terraria/creatures/crimera.png',
  pixie: '/terraria/creatures/pixie.png',
  kingSlime: '/terraria/creatures/king-slime.png',
  eyeOfCthulhu: '/terraria/creatures/eye-of-cthulhu.png',
  eaterOfWorlds: '/terraria/creatures/eater-of-worlds.png',
  brainOfCthulhu: '/terraria/creatures/brain-of-cthulhu.png',
  queenBee: '/terraria/creatures/queen-bee.png',
  skeletron: '/terraria/creatures/skeletron.png',
  deerclops: '/terraria/creatures/deerclops.png',
  wallOfFlesh: '/terraria/creatures/wall-of-flesh.png',
  queenSlime: '/terraria/creatures/queen-slime.png',
  theDestroyer: '/terraria/creatures/the-destroyer.png',
  theTwins: '/terraria/creatures/the-twins.png',
  skeletronPrime: '/terraria/creatures/skeletron-prime.png',
  plantera: '/terraria/creatures/plantera.png',
  golem: '/terraria/creatures/golem.png',
  empressOfLight: '/terraria/creatures/empress-of-light.png',
  dukeFishron: '/terraria/creatures/duke-fishron.png',
  lunaticCultist: '/terraria/creatures/lunatic-cultist.png',
  moonLord: '/terraria/creatures/moon-lord.png',
};

interface CreatureSpriteProps {
  creature: CreatureId;
  className?: string;
  width?: number | string;
  height?: number | string;
}

export function CreatureSprite({ creature, className, width, height }: CreatureSpriteProps) {
  const style: CSSProperties = {};
  if (width !== undefined) style.width = width;
  if (height !== undefined) style.height = height;

  return (
    <span
      className={`creature-sprite creature-sprite--${creature}${className ? ` ${className}` : ''}`}
      data-creature={creature}
      style={style}
      aria-hidden="true"
    >
      <img loading="lazy" decoding="async" src={CREATURE_IMAGES[creature]} alt="" draggable={false} />
    </span>
  );
}
