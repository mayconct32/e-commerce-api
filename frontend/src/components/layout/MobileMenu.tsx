import { useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function navClass(isActive: boolean): string {
  return `mobile-nav__link${isActive ? ' is-active' : ''}`;
}

interface MobileMenuProps {
  onClose: () => void;
}

export function MobileMenu({ onClose }: MobileMenuProps) {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { count } = useCart();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => !element.hasAttribute('disabled') && element.getClientRects().length > 0,
      );
      if (focusables.length === 0) return;
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [onClose]);

  function handleLogout() {
    onClose();
    logout();
    pushToast('Você saiu da conta. Até a próxima jornada!', { tone: 'info' });
    navigate('/');
  }

  const cartLabel = count === 0 ? 'Carrinho vazio' : `Carrinho com ${count} ${count === 1 ? 'item' : 'itens'}`;

  return (
    <div className="mobile-nav">
      <button
        type="button"
        className="mobile-nav__backdrop"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={panelRef}
        id="mobile-nav"
        className="mobile-nav__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Menu de navegação"
      >
        <div className="mobile-nav__head">
          <Link to="/" className="brand-link" onClick={onClose} aria-label="Empório do Mercador, início">
            <Logo compact />
          </Link>
          <button
            ref={closeRef}
            type="button"
            className="icon-btn"
            aria-label="Fechar menu"
            onClick={onClose}
          >
            <Icon name="close" size={22} />
          </button>
        </div>

        <div className="mobile-nav__body">
          <nav className="mobile-nav__links" aria-label="Navegação principal">
            <NavLink to="/" end className={({ isActive }) => navClass(isActive)} onClick={onClose}>
              <Icon name="leaf" size={18} />
              Início
            </NavLink>
            <NavLink to="/catalogo" className={({ isActive }) => navClass(isActive)} onClick={onClose}>
              <Icon name="package" size={18} />
              Catálogo
            </NavLink>
            <NavLink to="/carrinho" className={({ isActive }) => navClass(isActive)} onClick={onClose}>
              <Icon name="cart" size={18} />
              {cartLabel}
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/pedidos" className={({ isActive }) => navClass(isActive)} onClick={onClose}>
                <Icon name="clock" size={18} />
                Meus pedidos
              </NavLink>
            )}
            {isAdmin && (
              <NavLink
                to="/admin/produtos"
                className={({ isActive }) => navClass(isActive)}
                onClick={onClose}
              >
                <Icon name="lock" size={18} />
                Administração
              </NavLink>
            )}
          </nav>

          <div>
            <p className="mobile-nav__section-title">Sua conta</p>
            {isAuthenticated && user ? (
              <>
                <div className="mobile-nav__user">
                  <Icon name="user" size={26} />
                  <div>
                    <p className="mobile-nav__user-name">{user.full_name}</p>
                    <p className="mobile-nav__user-email">{user.email}</p>
                    <span className={`badge ${isAdmin ? 'badge--admin' : 'badge--user'}`}>
                      {isAdmin ? 'Administrador' : 'Aventureiro'}
                    </span>
                  </div>
                </div>
                <div className="mobile-nav__actions">
                  <Link to="/conta" className="btn btn--wood btn--block" onClick={onClose}>
                    <Icon name="user" size={18} />
                    Minha conta
                  </Link>
                  <button type="button" className="btn btn--ghost btn--block" onClick={handleLogout}>
                    <Icon name="logout" size={18} />
                    Sair da conta
                  </button>
                </div>
              </>
            ) : (
              <div className="mobile-nav__actions">
                <Link to="/login" className="btn btn--ghost btn--block" onClick={onClose}>
                  Entrar
                </Link>
                <Link to="/cadastro" className="btn btn--gold btn--block" onClick={onClose}>
                  Criar conta
                </Link>
              </div>
            )}
          </div>

          <p className="mobile-nav__foot">
            O mercador aguarda no balcão. Preços em reais e pagamento seguro via Stripe.
          </p>
        </div>
      </div>
    </div>
  );
}
