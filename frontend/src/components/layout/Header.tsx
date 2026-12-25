import { useCallback, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import { MobileMenu } from './MobileMenu';

function desktopNavClass({ isActive }: { isActive: boolean }): string {
  return `nav-link${isActive ? ' is-active' : ''}`;
}

export function Header() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { count } = useCart();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  function handleLogout() {
    logout();
    navigate('/');
    pushToast('Você saiu da conta. Até a próxima jornada!', { tone: 'info' });
  }

  const firstName = user?.full_name.trim().split(/\s+/)[0] ?? '';
  const cartAria =
    count === 0 ? 'Carrinho vazio' : `Carrinho com ${count} ${count === 1 ? 'item' : 'itens'}`;

  return (
    <header className="site-header">
      <div className="site-header__bar container">
        <Link to="/" className="brand-link" aria-label="Empório do Mercador, página inicial">
          <Logo />
        </Link>

        <nav className="main-nav" aria-label="Navegação principal">
          <NavLink to="/" end className={desktopNavClass}>
            Início
          </NavLink>
          <NavLink to="/catalogo" className={desktopNavClass}>
            Catálogo
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/pedidos" className={desktopNavClass}>
              Meus pedidos
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin/produtos" className={desktopNavClass}>
              Administração
            </NavLink>
          )}
        </nav>

        <div className="header-actions">
          <Link to="/carrinho" className="header-cart" aria-label={cartAria}>
            <Icon name="cart" size={22} />
            <span className="header-cart__label">Carrinho</span>
            {count > 0 && (
              <span className="header-cart__badge" aria-hidden="true">
                {count > 99 ? '99+' : count}
              </span>
            )}
          </Link>

          <div className="header-auth header-auth--desktop">
            {isAuthenticated && user ? (
              <>
                <Link
                  to="/conta"
                  className="account-link"
                  title={`Minha conta: ${user.full_name}`}
                >
                  <Icon name="user" size={18} />
                  <span className="account-link__name">
                    <span className="sr-only">Minha conta: </span>
                    {firstName}
                  </span>
                </Link>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={handleLogout}
                >
                  <Icon name="logout" size={16} />
                  Sair
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn--ghost btn--sm">
                  Entrar
                </Link>
                <Link to="/cadastro" className="btn btn--gold btn--sm">
                  Criar conta
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-label="Abrir menu de navegação"
            aria-haspopup="dialog"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            onClick={() => setMobileOpen(true)}
          >
            <Icon name="menu" size={22} />
          </button>
        </div>
      </div>

      {mobileOpen && <MobileMenu onClose={closeMobile} />}
    </header>
  );
}
