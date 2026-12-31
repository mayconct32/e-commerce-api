import type { CSSProperties } from 'react';
import type { NpcId } from '../../world/world';

/** Retratos oficiais dos NPCs de Terraria (ver public/terraria/CREDITS.md). */
const NPC_IMAGES: Record<NpcId, string> = {
  merchant: '/terraria/npc/merchant.png',
  guide: '/terraria/npc/guide.png',
  nurse: '/terraria/npc/nurse.png',
  armsDealer: '/terraria/npc/arms-dealer.png',
  demolitionist: '/terraria/npc/demolitionist.png',
  goblinTinkerer: '/terraria/npc/goblin-tinkerer.png',
  dryad: '/terraria/npc/dryad.png',
  wizard: '/terraria/npc/wizard.png',
  mechanic: '/terraria/npc/mechanic.png',
  clothier: '/terraria/npc/clothier.png',
  travelingMerchant: '/terraria/npc/traveling-merchant.png',
  angler: '/terraria/npc/angler.png',
  zoologist: '/terraria/npc/zoologist.png',
  golfer: '/terraria/npc/golfer.png',
  partyGirl: '/terraria/npc/party-girl.png',
  tavernkeep: '/terraria/npc/tavernkeep.png',
  truffle: '/terraria/npc/truffle.png',
  pirate: '/terraria/npc/pirate.png',
};

interface NpcSpriteProps {
  npc: NpcId;
  className?: string;
  x?: number;
  y?: number;
  width?: number | string;
  height?: number | string;
}

export function NpcSprite({ npc, className, width, height }: NpcSpriteProps) {
  const style: CSSProperties = {};
  if (width !== undefined) style.width = width;
  if (height !== undefined) style.height = height;

  return (
    <span
      className={`npc-sprite npc-sprite--${npc}${className ? ` ${className}` : ''}`}
      data-npc={npc}
      style={style}
      aria-hidden="true"
    >
      <img loading="lazy" decoding="async" src={NPC_IMAGES[npc]} alt="" draggable={false} />
    </span>
  );
}
