import type { CSSProperties } from 'react';

interface Spark {
  left: string;
  top: string;
  size: number;
  color: string;
  x: string;
  y: string;
  duration: string;
  delay: string;
  opacity?: number;
}

// Poeira pixelada em posições fixas: sem Math.random e sem repintar a página.
const SPARKS: Spark[] = [
  { left: '8%', top: '36%', size: 3, color: '#e2574b', x: '-34px', y: '-10px', duration: '1.5s', delay: '-0.2s' },
  { left: '6%', top: '48%', size: 4, color: '#b23a34', x: '-48px', y: '-4px', duration: '1.85s', delay: '-0.6s', opacity: 0.85 },
  { left: '11%', top: '58%', size: 2, color: '#ffbe72', x: '-28px', y: '9px', duration: '1.35s', delay: '-0.4s' },
  { left: '5%', top: '66%', size: 3, color: '#8f1b24', x: '-40px', y: '12px', duration: '1.95s', delay: '-1s' },
  { left: '12%', top: '40%', size: 2, color: '#8fe4ff', x: '-26px', y: '-14px', duration: '1.25s', delay: '-0.1s', opacity: 0.85 },
  { left: '9%', top: '52%', size: 3, color: '#f6e7c8', x: '-36px', y: '2px', duration: '1.65s', delay: '-0.8s' },
  { left: '3%', top: '30%', size: 2, color: '#79d8ff', x: '-30px', y: '-18px', duration: '1.45s', delay: '-0.5s', opacity: 0.8 },
  { left: '10%', top: '72%', size: 2, color: '#d95a45', x: '-24px', y: '15px', duration: '1.7s', delay: '-1.15s' },
  { left: '2%', top: '60%', size: 4, color: '#7c171f', x: '-44px', y: '7px', duration: '2.1s', delay: '-1.3s', opacity: 0.8 },
  { left: '4%', top: '76%', size: 2, color: '#ffd58a', x: '-22px', y: '16px', duration: '1.55s', delay: '-0.9s', opacity: 0.85 },
];

export function AmbientSky() {
  return (
    <div className="ambient-sky" aria-hidden="true">
      <div className="ambient-sky__flight">
        <span className="ambient-sky__aura" />
        <div className="ambient-sky__float">
          <div className="ambient-sky__sprite-window">
            <img
              className="ambient-sky__sprite"
              src="/terraria/creatures/eye-of-cthulhu-flight.png"
              alt=""
              width={768}
              height={48}
              decoding="async"
              fetchPriority="low"
              draggable={false}
            />
          </div>
        </div>
        {SPARKS.map((spark, index) => (
          <span
            key={index}
            className="ambient-sky__spark"
            style={
              {
                left: spark.left,
                top: spark.top,
                width: spark.size,
                height: spark.size,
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
      <span className="ambient-sky__falling-star" />
    </div>
  );
}
