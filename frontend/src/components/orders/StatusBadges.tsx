import type { Order } from '../../api/types';
import { orderStatusDisplay, paymentStatusDisplay } from '../../utils/orderStatus';

interface OrderStatusBadgesProps {
  order: Pick<Order, 'status' | 'payment_status'>;
}

/** Mostra o estado do pedido e do pagamento com rótulos em português. */
export function OrderStatusBadges({ order }: OrderStatusBadgesProps) {
  const orderStatus = orderStatusDisplay(order.status);
  const paymentStatus = paymentStatusDisplay(order.payment_status);

  return (
    <div className="order-badges" role="group" aria-label="Estado do pedido e do pagamento">
      <span className={`badge ${orderStatus.tone}`}>{orderStatus.label}</span>
      <span className={`badge ${paymentStatus.tone}`}>{paymentStatus.label}</span>
    </div>
  );
}
