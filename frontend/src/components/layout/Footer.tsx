import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FooterTreeline } from '../art/FooterTreeline';
import { Logo } from '../ui/Logo';

export function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <FooterTreeline />
      <div className="container">
        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <Link to="/" className="brand-link" aria-label="Empório do Mercador, página inicial">
              <Logo />
            </Link>
            <p>
              Um balcão para quem vive entre clareiras, cavernas e longas estradas. Escolha seus
              itens, guarde no saco e pague com segurança pelo Stripe.
            </p>
          </div>

          <nav aria-label="Navegação do rodapé">
            <h2 className="site-footer__heading">Navegar</h2>
            <ul className="site-footer__list">
              <li>
                <Link to="/">Início</Link>
              </li>
              <li>
                <Link to="/catalogo">Catálogo</Link>
              </li>
              <li>
                <Link to="/carrinho">Carrinho</Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Conta do usuário no rodapé">
            <h2 className="site-footer__heading">Conta</h2>
            <ul className="site-footer__list">
              {isAuthenticated ? (
                <>
                  <li>
                    <Link to="/pedidos">Meus pedidos</Link>
                  </li>
                  <li>
                    <Link to="/conta">Minha conta</Link>
                  </li>
                  {isAdmin && (
                    <li>
                      <Link to="/admin/produtos">Administração</Link>
                    </li>
                  )}
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login">Entrar</Link>
                  </li>
                  <li>
                    <Link to="/cadastro">Criar conta</Link>
                  </li>
                </>
              )}
            </ul>
          </nav>

          <div>
            <h2 className="site-footer__heading">Notas do pergaminho</h2>
            <p className="site-footer__note">
              Preços em reais, sujeitos à confirmação do servidor ao criar o pedido. Não há
              cupons, frete ou assinatura nesta loja.
            </p>
            <p className="site-footer__note">
              Projeto autoral de estudo, inspirado na estética de RPGs de exploração. Sem vínculo
              com Terraria ou Re-Logic.
            </p>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>© {year} Empório do Mercador</span>
          <span>Feito de blocos, moedas e código.</span>
        </div>
      </div>
    </footer>
  );
}
