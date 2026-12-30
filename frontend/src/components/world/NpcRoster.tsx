import { useState, type CSSProperties } from 'react';
import { NPCS, type NpcId } from '../../world/world';
import { NpcSprite } from '../art/NpcSprite';

const NPC_ORDER = Object.keys(NPCS) as NpcId[];

export function NpcRoster() {
  const [selectedId, setSelectedId] = useState<NpcId>('guide');
  const selected = NPCS[selectedId];
  const selectedStyle = { '--npc-accent': selected.accent } as CSSProperties;

  return (
    <div className="npc-roster">
      <div className="npc-roster__grid" role="group" aria-label="Moradores do mundo">
        {NPC_ORDER.map((id) => {
          const npc = NPCS[id];
          const active = id === selectedId;
          return (
            <button
              key={id}
              type="button"
              className={`npc-roster__slot${active ? ' npc-roster__slot--active' : ''}`}
              style={{ '--npc-accent': npc.accent } as CSSProperties}
              aria-pressed={active}
              aria-label={npc.name}
              title={`${npc.name} · ${npc.originalName}`}
              onClick={() => setSelectedId(id)}
            >
              <span className="npc-roster__sprite" aria-hidden="true">
                <NpcSprite npc={id} />
              </span>
              <span className="npc-roster__label" aria-hidden="true">
                {npc.name}
              </span>
            </button>
          );
        })}
      </div>

      <aside
        className="npc-roster__card"
        style={selectedStyle}
        aria-live="polite"
        aria-label="Morador selecionado"
      >
        <div className="npc-roster__frame" aria-hidden="true">
          <NpcSprite npc={selectedId} />
        </div>
        <div className="npc-roster__info">
          <span className="npc-roster__original">{selected.originalName}</span>
          <h3>{selected.name}</h3>
          <p>{selected.role}</p>
        </div>
      </aside>
    </div>
  );
}
