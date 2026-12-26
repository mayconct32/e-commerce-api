import { NpcSprite } from './NpcSprite';

/**
 * O Mercador é a figura central do empório. A arte é uma interpretação
 * original em pixel art, inspirada em comerciantes de RPGs de exploração.
 */
export function MerchantSprite() {
  return <NpcSprite npc="merchant" className="merchant-sprite" />;
}
