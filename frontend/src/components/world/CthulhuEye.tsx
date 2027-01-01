// Arte pixelada original do Olho de Cthulhu, em grade 48x32.
// Camadas separadas permitem animar tentáculos e o olhar sem custo de imagem.
interface EyePath {
  fill: string;
  d: string;
}

const TENDRILS: EyePath[] = [
  { fill: '#250910', d: 'M0 1h2v1h-2zM2 2h3v1h-3zM7 2h1v1h-1zM8 3h1v1h-1zM10 3h5v1h-5zM0 4h1v1h-1zM15 4h2v1h-2zM1 5h1v1h-1zM17 5h2v1h-2zM2 6h4v1h-4zM18 6h1v1h-1zM6 7h1v1h-1zM19 7h1v1h-1zM2 8h3v1h-3zM7 8h5v1h-5zM19 8h1v1h-1zM0 9h2v1h-2zM5 9h2v1h-2zM8 9h6v1h-6zM18 9h1v1h-1zM13 10h2v1h-2zM17 10h2v1h-2zM15 11h2v1h-2zM0 12h2v1h-2zM3 12h1v1h-1zM10 12h2v1h-2zM3 13h1v1h-1zM6 13h3v1h-3zM12 13h3v1h-3zM0 14h6v1h-6zM7 14h4v1h-4zM13 14h1v1h-1zM4 15h3v1h-3zM14 15h1v1h-1zM14 16h1v1h-1zM13 17h1v1h-1zM0 18h3v1h-3zM5 18h2v1h-2zM8 18h3v1h-3zM12 18h2v1h-2zM3 19h2v1h-2zM6 19h3v1h-3zM10 19h2v1h-2zM14 19h1v1h-1zM3 20h3v1h-3zM0 21h2v1h-2zM3 21h1v1h-1zM14 22h2v1h-2zM6 23h1v1h-1zM12 23h2v1h-2zM16 23h2v1h-2zM0 24h2v1h-2zM5 24h1v1h-1zM7 24h6v1h-6zM17 24h1v1h-1zM2 25h3v1h-3zM7 25h1v1h-1zM18 25h1v1h-1zM6 26h1v1h-1zM18 26h1v1h-1zM5 27h1v1h-1zM17 27h1v1h-1zM2 28h3v1h-3zM16 28h2v1h-2zM1 29h1v1h-1zM9 29h1v1h-1zM14 29h2v1h-2zM1 30h1v1h-1zM8 30h1v1h-1zM10 30h4v1h-4zM2 31h6v1h-6z' },
  { fill: '#7c171f', d: 'M0 2h2v1h-2zM5 2h2v1h-2zM0 3h5v1h-5zM6 3h2v1h-2zM1 4h2v1h-2zM8 4h7v1h-7zM2 5h4v1h-4zM9 5h1v1h-1zM15 5h2v1h-2zM6 6h1v1h-1zM17 6h1v1h-1zM7 7h1v1h-1zM18 7h1v1h-1zM12 8h1v1h-1zM18 8h1v1h-1zM2 9h3v1h-3zM7 9h1v1h-1zM14 9h1v1h-1zM17 9h1v1h-1zM0 10h4v1h-4zM5 10h2v1h-2zM15 10h2v1h-2zM0 11h4v1h-4zM14 11h1v1h-1zM4 12h1v1h-1zM14 12h1v1h-1zM4 13h1v1h-1zM9 13h3v1h-3zM6 14h1v1h-1zM12 14h1v1h-1zM0 15h4v1h-4zM13 15h1v1h-1zM0 16h2v1h-2zM4 16h1v1h-1zM13 16h1v1h-1zM0 17h3v1h-3zM8 17h1v1h-1zM12 17h1v1h-1zM3 18h1v1h-1zM7 18h1v1h-1zM11 18h1v1h-1zM5 19h1v1h-1zM9 19h1v1h-1zM13 19h1v1h-1zM8 20h1v1h-1zM14 20h1v1h-1zM4 21h1v1h-1zM14 21h1v1h-1zM0 22h4v1h-4zM6 22h1v1h-1zM13 22h1v1h-1zM0 23h4v1h-4zM5 23h1v1h-1zM7 23h5v1h-5zM14 23h2v1h-2zM2 24h3v1h-3zM13 24h1v1h-1zM16 24h1v1h-1zM8 25h5v1h-5zM17 25h1v1h-1zM7 26h1v1h-1zM11 26h1v1h-1zM17 26h1v1h-1zM6 27h1v1h-1zM16 27h1v1h-1zM5 28h2v1h-2zM9 28h1v1h-1zM14 28h2v1h-2zM2 29h4v1h-4zM7 29h2v1h-2zM10 29h4v1h-4zM2 30h6v1h-6z' },
  { fill: '#c22b2f', d: 'M5 3h1v1h-1zM3 4h5v1h-5zM6 5h3v1h-3zM10 5h5v1h-5zM7 6h10v1h-10zM8 7h10v1h-10zM13 8h5v1h-5zM15 9h2v1h-2zM4 10h1v1h-1zM7 10h6v1h-6zM4 11h10v1h-10zM5 12h5v1h-5zM12 12h2v1h-2zM5 13h1v1h-1zM11 14h1v1h-1zM7 15h6v1h-6zM2 16h2v1h-2zM5 16h8v1h-8zM3 17h5v1h-5zM9 17h3v1h-3zM4 18h1v1h-1zM12 19h1v1h-1zM6 20h2v1h-2zM9 20h5v1h-5zM5 21h9v1h-9zM4 22h2v1h-2zM7 22h6v1h-6zM4 23h1v1h-1zM14 24h2v1h-2zM13 25h4v1h-4zM8 26h3v1h-3zM12 26h5v1h-5zM7 27h9v1h-9zM7 28h2v1h-2zM10 28h4v1h-4zM6 29h1v1h-1z' },
];

const BODY: EyePath[] = [
  { fill: '#250910', d: 'M20 4h8v1h-8zM18 5h3v1h-3zM27 5h3v1h-3zM17 6h1v1h-1zM30 6h2v1h-2zM15 7h2v1h-2zM31 7h2v1h-2zM14 8h1v1h-1zM32 8h2v1h-2zM13 9h2v1h-2zM33 9h2v1h-2zM34 10h2v1h-2zM12 11h1v1h-1zM35 11h1v1h-1zM12 12h1v1h-1zM35 12h1v1h-1zM11 13h2v1h-2zM35 13h2v1h-2zM11 14h1v1h-1zM36 14h1v1h-1zM11 15h1v1h-1zM36 15h1v1h-1zM36 16h1v1h-1zM11 17h1v1h-1zM36 17h1v1h-1zM11 18h2v1h-2zM35 18h2v1h-2zM12 19h1v1h-1zM35 19h1v1h-1zM12 20h1v1h-1zM35 20h1v1h-1zM34 21h2v1h-2zM13 22h2v1h-2zM33 22h2v1h-2zM14 23h2v1h-2zM32 23h2v1h-2zM15 24h1v1h-1zM31 24h2v1h-2zM16 25h2v1h-2zM30 25h2v1h-2zM18 26h1v1h-1zM20 26h1v1h-1zM27 26h3v1h-3zM20 27h8v1h-8z' },
  { fill: '#7c171f', d: 'M14 10h1v1h-1zM13 11h1v1h-1zM13 12h1v1h-1zM13 13h1v1h-1zM12 14h1v1h-1zM12 15h1v1h-1zM12 17h1v1h-1zM13 18h1v1h-1zM13 19h1v1h-1zM13 20h1v1h-1zM14 21h1v1h-1zM15 22h1v1h-1z' },
  { fill: '#a8242a', d: 'M16 6h1v1h-1zM17 7h1v1h-1zM20 7h1v1h-1zM15 8h1v1h-1zM17 8h1v1h-1zM19 8h3v1h-3zM15 9h1v1h-1zM19 9h1v1h-1zM22 9h1v1h-1zM12 10h2v1h-2zM15 10h1v1h-1zM23 10h1v1h-1zM14 11h1v1h-1zM16 12h1v1h-1zM19 12h2v1h-2zM18 13h1v1h-1zM18 14h1v1h-1zM14 15h1v1h-1zM16 15h1v1h-1zM18 15h1v1h-1zM11 16h3v1h-3zM17 16h2v1h-2zM16 18h1v1h-1zM16 19h1v1h-1zM14 20h1v1h-1zM12 21h2v1h-2zM16 21h1v1h-1zM17 22h4v1h-4zM18 23h1v1h-1zM16 24h1v1h-1zM18 24h1v1h-1zM14 25h2v1h-2zM18 25h1v1h-1zM19 26h1v1h-1z' },
  { fill: '#c22b2f', d: 'M21 5h6v1h-6zM18 6h3v1h-3zM27 6h3v1h-3zM18 7h1v1h-1zM16 8h1v1h-1zM18 9h1v1h-1zM15 11h1v1h-1zM17 13h1v1h-1zM15 15h1v1h-1zM15 20h1v1h-1zM16 23h1v1h-1zM17 24h1v1h-1z' },
  { fill: '#b3a38f', d: 'M21 6h3v1h-3zM19 7h1v1h-1zM21 7h3v1h-3zM18 8h1v1h-1zM22 8h1v1h-1zM16 9h2v1h-2zM20 9h2v1h-2zM16 10h6v1h-6zM16 11h5v1h-5zM14 12h2v1h-2zM17 12h2v1h-2zM14 13h3v1h-3zM19 13h1v1h-1zM13 14h5v1h-5zM13 15h1v1h-1zM17 15h1v1h-1zM14 16h3v1h-3zM13 17h5v1h-5zM14 18h2v1h-2zM14 19h2v1h-2z' },
  { fill: '#d8ccba', d: 'M24 6h3v1h-3zM24 7h4v1h-4zM23 8h5v1h-5zM23 9h4v1h-4zM22 10h1v1h-1zM24 10h3v1h-3zM21 11h5v1h-5zM21 12h4v1h-4zM20 13h5v1h-5zM19 14h5v1h-5zM19 15h5v1h-5zM19 16h4v1h-4zM18 17h4v1h-4zM17 18h5v1h-5zM17 19h4v1h-4zM16 20h5v1h-5zM15 21h1v1h-1zM17 21h3v1h-3zM16 22h1v1h-1zM17 23h1v1h-1z' },
  { fill: '#f1e8d8', d: 'M28 7h3v1h-3zM28 8h3v1h-3zM27 9h4v1h-4zM27 10h4v1h-4zM33 10h1v1h-1zM26 11h5v1h-5zM33 11h2v1h-2zM25 12h6v1h-6zM33 12h2v1h-2zM25 13h6v1h-6zM33 13h2v1h-2zM24 14h7v1h-7zM33 14h3v1h-3zM24 15h7v1h-7zM33 15h3v1h-3zM23 16h8v1h-8zM33 16h3v1h-3zM22 17h9v1h-9zM33 17h3v1h-3zM22 18h13v1h-13zM21 19h14v1h-14zM21 20h14v1h-14zM20 21h14v1h-14zM21 22h12v1h-12zM19 23h13v1h-13zM19 24h12v1h-12zM19 25h11v1h-11zM21 26h6v1h-6z' },
  { fill: '#fffaf0', d: 'M31 8h1v1h-1zM31 9h2v1h-2zM31 10h2v1h-2zM31 11h2v1h-2zM31 12h2v1h-2zM31 13h2v1h-2zM31 14h2v1h-2zM31 15h2v1h-2zM31 16h2v1h-2zM31 17h2v1h-2z' },
];

const IRIS: EyePath[] = [
  { fill: '#17225c', d: 'M26 11h6v1h-6zM25 12h2v1h-2zM31 12h2v1h-2zM24 13h1v1h-1zM33 13h1v1h-1zM24 14h1v1h-1zM33 14h1v1h-1zM23 15h1v1h-1zM34 15h1v1h-1zM23 16h1v1h-1zM34 16h1v1h-1zM23 17h1v1h-1zM34 17h1v1h-1zM24 18h1v1h-1zM33 18h1v1h-1zM24 19h1v1h-1zM33 19h1v1h-1zM25 20h2v1h-2zM32 20h1v1h-1zM26 21h6v1h-6z' },
  { fill: '#2851c7', d: 'M27 12h4v1h-4zM25 13h1v1h-1zM31 13h2v1h-2zM25 14h1v1h-1zM32 14h1v1h-1zM24 15h2v1h-2zM32 15h2v1h-2zM24 16h1v1h-1zM33 16h1v1h-1zM24 17h2v1h-2zM32 17h2v1h-2zM25 18h1v1h-1zM32 18h1v1h-1zM25 19h2v1h-2zM32 19h1v1h-1zM27 20h4v1h-4z' },
  { fill: '#3f8be8', d: 'M27 15h1v1h-1zM31 15h1v1h-1zM27 16h1v1h-1zM32 16h1v1h-1zM27 17h1v1h-1zM27 18h1v1h-1zM31 18h1v1h-1zM27 19h4v1h-4z' },
  { fill: '#79d8ff', d: 'M28 13h3v1h-3zM27 14h5v1h-5zM26 15h1v1h-1zM25 16h2v1h-2zM26 17h1v1h-1zM26 18h1v1h-1zM31 19h1v1h-1zM31 20h1v1h-1z' },
  { fill: '#0d0b16', d: 'M28 15h3v1h-3zM28 16h4v1h-4zM28 17h4v1h-4zM28 18h3v1h-3z' },
  { fill: '#ffffff', d: 'M26 13h2v1h-2zM26 14h1v1h-1z' },
];

export function CthulhuEye({ className }: { className?: string }) {
  return (
    <svg
      className={className ? `cthulhu-eye ${className}` : 'cthulhu-eye'}
      viewBox="0 0 48 32"
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
    >
      <g className="cthulhu-eye__tendrils">
        {TENDRILS.map((path) => (
          <path key={path.fill} fill={path.fill} d={path.d} />
        ))}
      </g>
      <g className="cthulhu-eye__body">
        {BODY.map((path) => (
          <path key={path.fill} fill={path.fill} d={path.d} />
        ))}
      </g>
      <g className="cthulhu-eye__iris">
        {IRIS.map((path) => (
          <path key={path.fill} fill={path.fill} d={path.d} />
        ))}
      </g>
    </svg>
  );
}
