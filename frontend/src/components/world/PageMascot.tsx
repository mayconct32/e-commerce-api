import { CREATURES, type CreatureId } from '../../world/creatures';
import { NPCS, type NpcId } from '../../world/world';
import { CreatureSprite } from '../art/CreatureSprite';
import { NpcSprite } from '../art/NpcSprite';

type PageMascotProps = {
  label?: string;
  className?: string;
} & (
  | { npc: NpcId; creature?: never }
  | { creature: CreatureId; npc?: never }
);

/** Retrato de um NPC ou criatura para acompanhar o título de uma página. */
export function PageMascot({ npc, creature, label, className }: PageMascotProps) {
  if (creature) {
    const profile = CREATURES[creature];
    return (
      <div
        className={`page-mascot page-mascot--creature${className ? ` ${className}` : ''}`}
        aria-hidden="true"
        data-creature={creature}
      >
        <span className="page-mascot__sprite">
          <CreatureSprite creature={creature} />
        </span>
        <span className="page-mascot__name">{label ?? profile.name}</span>
      </div>
    );
  }

  const profile = NPCS[npc];
  return (
    <div
      className={`page-mascot${className ? ` ${className}` : ''}`}
      aria-hidden="true"
      data-npc={npc}
    >
      <span className="page-mascot__sprite">
        <NpcSprite npc={npc} />
      </span>
      <span className="page-mascot__name">{label ?? profile.name}</span>
    </div>
  );
}
