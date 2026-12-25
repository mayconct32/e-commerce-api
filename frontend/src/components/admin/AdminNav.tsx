import { NavLink } from 'react-router-dom';
import { Icon } from '../ui/Icon';

export function AdminNav() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `admin-tab${isActive ? ' admin-tab--active' : ''}`;

  return (
    <nav className="admin-tabs" aria-label="Seções da administração">
      <NavLink to="/admin/produtos" className={linkClass}>
        <Icon name="package" size={18} />
        Produtos
      </NavLink>
      <NavLink to="/admin/usuarios" className={linkClass}>
        <Icon name="user" size={18} />
        Usuários
      </NavLink>
    </nav>
  );
}
