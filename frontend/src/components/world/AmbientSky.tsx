import type { CSSProperties } from 'react';
import { CthulhuEye } from './CthulhuEye';

interface Spark {
  left: string;
  top: string;
  size: number;
  color: string;
  x: string;
  y: string;
  duration: string;
  delay: string;
}

// Rastro de pixels em posições fixas: sem Math.random e sem repintar a página.
const SPARKS: Spark[] = [
  { left: '9%', top: '34%', size: 5, color: '#e84a42', x: '-64px', y: '-24px', duration: '1.35s', delay: '-0.15s' },
  { left: '6%', top: '46%', size: 8, color: '#c22b2f', x: '-88px', y: '-8px', duration: '1.6s', delay: '-0.55s' },
  { left: '11%', top: '58%', size: 4, color: '#ffc46b', x: '-52px', y: '18px', duration: '1.15s', delay: '-0.35s' },
  { left: '5%', top: '66%', size: 7, color: '#a8242a', x: '-74px', y: '26px', duration: '1.75s', delay: '-0.95s' },
  { left: '13%', top: '40%', size: 3, color: '#8fe4ff', x: '-46px', y: '-30px', duration: '1.05s', delay: '-0.05s' },
  { left: '8%', top: '52%', size: 6, color: '#f1e8d8', x: '-70px', y: '4px', duration: '1.45s', delay: '-0.75s' },
  { left: '3%', top: '28%', size: 4, color: '#79d8ff', x: '-58px', y: '-34px', duration: '1.25s', delay: '-0.45s' },
  { left: '10%', top: '72%', size: 4, color: '#ff8a5c', x: '-48px', y: '32px', duration: '1.55s', delay: '-1.1s' },
  { left: '2%', top: '60%', size: 6, color: '#7c171f', x: '-82px', y: '14px', duration: '1.9s', delay: '-1.25s' },
  { left: '12%', top: '24%', size: 4, color: '#ff5b4d', x: '-64px', y: '-38px', duration: '1.7s', delay: '-0.65s' },
  { left: '7%', top: '44%', size: 3, color: '#fff3d6', x: '-42px', y: '-12px', duration: '1.1s', delay: '-0.85s' },
  { left: '4%', top: '78%', size: 5, color: '#b8262e', x: '-60px', y: '36px', duration: '1.8s', delay: '-0.25s' },
  { left: '0%', top: '50%', size: 7, color: '#8f1b24', x: '-96px', y: '2px', duration: '2.05s', delay: '-1.5s' },
  { left: '14%', top: '64%', size: 4, color: '#d83a32', x: '-58px', y: '24px', duration: '1.3s', delay: '-0.2s' },
  { left: '1%', top: '36%', size: 4, color: '#ffb0a0', x: '-52px', y: '-28px', duration: '1.2s', delay: '-1.0s' },
  { left: '6%', top: '80%', size: 3, color: '#ffdc8a', x: '-40px', y: '30px', duration: '1.5s', delay: '-1.35s' },
];

export function AmbientSky() {
  return (
    <div className="ambient-sky" aria-hidden="true">
      <div className="ambient-sky__flight">
        <span className="ambient-sky__aura" />
        <div className="ambient-sky__float">
          <CthulhuEye className="ambient-sky__eye" />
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
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="ambient-sky__bossbar">
        <span className="ambient-sky__bossbar-name">Olho de Cthulhu</span>
        <div className="ambient-sky__bossbar-track">
          <span className="ambient-sky__bossbar-fill" />
        </div>
      </div>
      <span className="ambient-sky__falling-star" />
    </div>
  );
}
