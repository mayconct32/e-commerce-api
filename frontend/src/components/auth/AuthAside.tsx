import { MerchantSprite } from '../art/MerchantSprite';
import { Icon } from '../ui/Icon';

interface AuthAsideProps {
  title: string;
  text: string;
}

export function AuthAside({ title, text }: AuthAsideProps) {
  return (
    <aside className="auth-aside panel panel--wood" aria-label="Sobre sua conta no empório">
      <div className="auth-aside__sprite" aria-hidden="true">
        <MerchantSprite />
      </div>
      <p className="eyebrow">Do balcão para a estrada</p>
      <h2>{title}</h2>
      <p className="auth-aside__text">{text}</p>
      <ul className="auth-aside__list">
        <li>
          <Icon name="cart" size={18} />
          <span>
            <strong>Saco guardado neste navegador.</strong> Monte sua lista antes ou depois de
            entrar; os itens continuam aqui.
          </span>
        </li>
        <li>
          <Icon name="package" size={18} />
          <span>
            <strong>Pedidos com valores confirmados pelo servidor.</strong> Preços e total são
            recalculados na criação do pedido.
          </span>
        </li>
        <li>
          <Icon name="shield" size={18} />
          <span>
            <strong>Pagamento via Stripe Checkout.</strong> Em reais, sem cupons, frete ou
            assinatura nesta loja.
          </span>
        </li>
      </ul>
    </aside>
  );
}
