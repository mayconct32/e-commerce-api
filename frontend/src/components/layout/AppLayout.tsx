import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { AmbientSky } from '../world/AmbientSky';
import { RouteSkeleton } from '../ui/RouteSkeleton';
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
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<RouteSkeleton />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <MusicPlayer />
      <AmbientSky />
    </WorldFrame>
  );
}
