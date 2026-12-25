import type { CartFailureReason } from './cart';

export function cartFailureMessage(reason: CartFailureReason): string {
  switch (reason) {
    case 'max_items':
      return 'Seu saco já tem 50 produtos diferentes, o limite do carrinho local. Remova algum item antes de adicionar outro.';
    case 'max_quantity':
      return 'Este item já está com 100 unidades no saco, o limite por produto. Ajuste a quantidade no carrinho se precisar.';
    case 'invalid_product':
    default:
      return 'Não foi possível adicionar este item ao saco. Confira os dados do produto e tente novamente.';
  }
}
