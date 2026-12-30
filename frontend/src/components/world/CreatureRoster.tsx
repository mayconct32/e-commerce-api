import { useState, type CSSProperties } from 'react';
import {
  CREATURES,
  CREATURE_KINDS,
  CREATURE_KIND_LABEL,
  CREATURE_KIND_PLURAL,
  creaturesByKind,
  type CreatureId,
  type CreatureKind,
} from '../../world/creatures';
import { CreatureSprite } from '../art/CreatureSprite';

export function CreatureRoster() {
  const [kind, setKind] = useState<CreatureKind>('boss');
  const [selectedId, setSelectedId] = useState<CreatureId>('eyeOfCthulhu');
  const list = creaturesByKind(kind);
  const selected = CREATURES[selectedId];

  function handleKind(nextKind: CreatureKind) {
    setKind(nextKind);
    setSelectedId(creaturesByKind(nextKind)[0]!);
  }

  return (
    <div
      className="creature-roster"
      style={{ '--creature-accent': selected.accent } as CSSProperties}
    >
      <div className="creature-roster__tabs" role="group" aria-label="Categorias de criaturas">
        {CREATURE_KINDS.map((id) => {
          const active = id === kind;
          const count = creaturesByKind(id).length;
          return (
            <button
              key={id}
              type="button"
              className={`creature-roster__tab${active ? ' creature-roster__tab--active' : ''}`}
              aria-pressed={active}
              onClick={() => handleKind(id)}
            >
              {CREATURE_KIND_PLURAL[id]}
              <span aria-hidden="true">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="creature-roster__body">
        <div
          className="creature-roster__grid"
          role="group"
          aria-label={`Criaturas: ${CREATURE_KIND_PLURAL[kind]}`}
        >
          {list.map((id) => {
            const creature = CREATURES[id];
            const active = id === selectedId;
            return (
              <button
                key={id}
                type="button"
                className={`creature-roster__slot creature-roster__slot--${creature.kind}${
                  active ? ' creature-roster__slot--active' : ''
                }`}
                style={{ '--creature-accent': creature.accent } as CSSProperties}
                aria-pressed={active}
                aria-label={creature.name}
                title={`${creature.name} · ${creature.originalName}`}
                onClick={() => setSelectedId(id)}
              >
                <span className="creature-roster__sprite" aria-hidden="true">
                  <CreatureSprite creature={id} />
                </span>
                <span className="creature-roster__label" aria-hidden="true">
                  {creature.name}
                </span>
              </button>
            );
          })}
        </div>

        <aside
          className="creature-roster__card"
          aria-live="polite"
          aria-label="Criatura selecionada"
        >
          <div className="creature-roster__frame" aria-hidden="true">
            <CreatureSprite creature={selectedId} />
          </div>
          <div className="creature-roster__info">
            <span className="creature-roster__kind">{CREATURE_KIND_LABEL[selected.kind]}</span>
            <span className="creature-roster__original">{selected.originalName}</span>
            <h3>{selected.name}</h3>
            <p>{selected.role}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
