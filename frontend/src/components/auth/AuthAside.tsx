import type { CreatureId } from '../../world/creatures';
import type { NpcId } from '../../world/world';
import { CreatureSprite } from '../art/CreatureSprite';
import { NpcSprite } from '../art/NpcSprite';
import { Icon } from '../ui/Icon';

interface AuthAsideProps {
  npcs?: NpcId[];
  creatures?: CreatureId[];
}

export function AuthAside({
  npcs = ['merchant', 'guide'],
  creatures = ['bunny'],
}: AuthAsideProps) {
  return (
    <aside className="auth-aside panel panel--wood" aria-label="Conta do empório">
      <div className="auth-aside__scene" aria-hidden="true">
        <div className="auth-aside__actors">
          {npcs.map((npc) => (
            <div key={npc} className={`auth-aside__actor auth-aside__actor--${npc}`}>
              <NpcSprite npc={npc} />
            </div>
          ))}
        </div>
        <div className="auth-aside__critters">
          {creatures.map((creature) => (
            <div key={creature} className={`auth-aside__critter auth-aside__critter--${creature}`}>
              <CreatureSprite creature={creature} />
            </div>
          ))}
        </div>
        <div className="auth-aside__ground" />
      </div>

      <h2>Conta do empório</h2>
      <ul className="auth-aside__list">
        <li>
          <Icon name="cart" size={18} />
          <strong>Saco guardado neste navegador</strong>
        </li>
        <li>
          <Icon name="package" size={18} />
          <strong>Histórico de pedidos</strong>
        </li>
        <li>
          <Icon name="shield" size={18} />
          <strong>Pagamento pelo Stripe</strong>
        </li>
      </ul>
    </aside>
  );
}
