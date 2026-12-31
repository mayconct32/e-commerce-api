/** Esqueleto exibido enquanto o chunk da rota é carregado. */
export function RouteSkeleton() {
  return (
    <div className="container route-skeleton" aria-busy="true">
      <p className="sr-only" role="status">
        Carregando a página…
      </p>
      <div className="skeleton route-skeleton__title" aria-hidden="true" />
      <div className="skeleton route-skeleton__lead" aria-hidden="true" />
      <div className="route-skeleton__grid" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="skeleton route-skeleton__card" />
        ))}
      </div>
    </div>
  );
}
