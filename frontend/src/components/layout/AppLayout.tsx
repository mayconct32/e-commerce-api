import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { LoadingBlock } from '../ui/PixelLoader';
import { WorldFrame } from '../world/WorldFrame';
import { MusicPlayer } from '../music/MusicPlayer';
import { Footer } from './Footer';
import { Header } from './Header';

export function AppLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <WorldFrame>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Header />
      <main id="conteudo" className="site-main" tabIndex={-1}>
        <Suspense
          fallback={
            <div className="container route-loading" aria-busy="true">
              <LoadingBlock label="Abrindo a página…" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <MusicPlayer />
    </WorldFrame>
  );
}
