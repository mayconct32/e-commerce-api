import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-500.css';
import '@fontsource/pixelify-sans/latin-600.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/atkinson-hyperlegible/latin-400.css';
import '@fontsource/atkinson-hyperlegible/latin-700.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/layout.css';
import './styles/product.css';
import './styles/home.css';
import './styles/catalog.css';
import './styles/product-detail.css';
import './styles/cart.css';
import './styles/auth.css';
import './styles/checkout.css';
import './styles/orders.css';
import './styles/payment.css';
import './styles/admin.css';
import './styles/world.css';
import './styles/terraria.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
