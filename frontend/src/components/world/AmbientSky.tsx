/**
 * Camada ambiente global: o Olho de Cthulhu cruza o céu de vez em quando,
 * escoltado por dois Olhos Demoníacos. Puramente decorativa, sem capturar
 * cliques nem leitura de tela, e desligada por prefers-reduced-motion.
 */
export function AmbientSky() {
  return (
    <div className="ambient-sky" aria-hidden="true">
      <div className="ambient-sky__flight">
        <span className="ambient-sky__trail" />
        <img
          className="ambient-sky__boss"
          src="/terraria/creatures/eye-of-cthulhu.png"
          alt=""
          width={110}
          height={152}
          decoding="async"
          draggable={false}
        />
        <span className="ambient-sky__escort ambient-sky__escort--a">
          <img
            src="/terraria/creatures/demon-eye.png"
            alt=""
            width={36}
            height={22}
            decoding="async"
            draggable={false}
          />
        </span>
        <span className="ambient-sky__escort ambient-sky__escort--b">
          <img
            src="/terraria/creatures/demon-eye.png"
            alt=""
            width={36}
            height={22}
            decoding="async"
            draggable={false}
          />
        </span>
      </div>
      <span className="ambient-sky__falling-star" />
    </div>
  );
}
