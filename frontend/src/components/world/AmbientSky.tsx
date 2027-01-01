import type { CSSProperties } from 'react';

const SPRITE_SRC = '/terraria/creatures/eye-of-cthulhu-flight.png';

interface Spark {
  left: string;
  top: string;
  width: number;
  height: number;
  color: string;
  x: string;
  y: string;
  duration: string;
  delay: string;
  opacity?: number;
}

// Poeira e brasas pixeladas em posições fixas: sem Math.random e sem repintar a página.
const SPARKS: Spark[] = [
  { left: '9%', top: '32%', width: 5, height: 2, color: '#e2574b', x: '-46px', y: '-12px', duration: '1.55s', delay: '-0.2s' },
  { left: '6%', top: '45%', width: 4, height: 4, color: '#b23a34', x: '-60px', y: '-6px', duration: '1.95s', delay: '-0.65s', opacity: 0.85 },
  { left: '12%', top: '57%', width: 3, height: 3, color: '#ffbe72', x: '-34px', y: '11px', duration: '1.35s', delay: '-0.4s' },
  { left: '5%', top: '66%', width: 6, height: 2, color: '#8f1b24', x: '-54px', y: '14px', duration: '2.05s', delay: '-1.05s', opacity: 0.9 },
  { left: '13%', top: '39%', width: 3, height: 3, color: '#8fe4ff', x: '-32px', y: '-16px', duration: '1.3s', delay: '-0.1s', opacity: 0.85 },
  { left: '9%', top: '51%', width: 4, height: 4, color: '#f6e7c8', x: '-44px', y: '2px', duration: '1.75s', delay: '-0.8s' },
  { left: '3%', top: '28%', width: 2, height: 2, color: '#79d8ff', x: '-36px', y: '-20px', duration: '1.5s', delay: '-0.5s', opacity: 0.8 },
  { left: '11%', top: '72%', width: 5, height: 2, color: '#d95a45', x: '-30px', y: '17px', duration: '1.8s', delay: '-1.15s' },
  { left: '2%', top: '60%', width: 3, height: 5, color: '#7c171f', x: '-50px', y: '8px', duration: '2.15s', delay: '-1.35s', opacity: 0.8 },
  { left: '4%', top: '78%', width: 4, height: 3, color: '#ffd58a', x: '-26px', y: '17px', duration: '1.65s', delay: '-0.9s', opacity: 0.85 },
  { left: '8%', top: '25%', width: 3, height: 3, color: '#ff8a70', x: '-28px', y: '-18px', duration: '1.45s', delay: '-0.3s' },
  { left: '1%', top: '50%', width: 5, height: 2, color: '#a8242a', x: '-60px', y: '0px', duration: '2.25s', delay: '-1.6s', opacity: 0.75 },
  { left: '7%', top: '40%', width: 2, height: 2, color: '#ffffff', x: '-24px', y: '-8px', duration: '1.4s', delay: '-1.1s', opacity: 0.75 },
  { left: '10%', top: '64%', width: 3, height: 2, color: '#cf2f32', x: '-38px', y: '9px', duration: '1.9s', delay: '-0.45s' },
];

const spriteImageProps = {
  src: SPRITE_SRC,
  alt: '',
  width: 1152,
  height: 54,
  decoding: 'async' as const,
  fetchPriority: 'low' as const,
  draggable: false,
};

export function AmbientSky() {
  return (
    <div className="ambient-sky" aria-hidden="true">
      <div className="ambient-sky__flight">
        <span className="ambient-sky__aura" />
        <div className="ambient-sky__float">
          <div className="ambient-sky__sprite-window">
            <img className="ambient-sky__sprite" {...spriteImageProps} />
          </div>
        </div>
        <div className="ambient-sky__servant ambient-sky__servant--one">
          <img {...spriteImageProps} />
        </div>
        <div className="ambient-sky__servant ambient-sky__servant--two">
          <img {...spriteImageProps} />
        </div>
        {SPARKS.map((spark, index) => (
          <span
            key={index}
            className="ambient-sky__spark"
            style={
              {
                left: spark.left,
                top: spark.top,
                width: spark.width,
                height: spark.height,
                backgroundColor: spark.color,
                '--spark-x': spark.x,
                '--spark-y': spark.y,
                '--spark-duration': spark.duration,
                '--spark-delay': spark.delay,
                '--spark-opacity': spark.opacity ?? 1,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <span className="ambient-sky__omen">Você sente uma presença maligna observando você...</span>
      <span className="ambient-sky__falling-star" />
    </div>
  );
}
