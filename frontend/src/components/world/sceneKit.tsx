import type { ReactNode } from 'react';
import { NpcSprite } from '../art/NpcSprite';
import type { BiomeId, NpcId, SkyState } from '../../world/world';

export const SCENE_WIDTH = 960;
export const SCENE_HEIGHT = 420;
export const HORIZON_Y = 300;

export interface TerrainProps {
  /** Reservado para cenas que queiram reagir ao horário. */
  phase?: SkyState['phase'];
}

const STARS: Array<{ x: number; y: number; size: number; twinkle: boolean }> = Array.from(
  { length: 46 },
  (_, index) => ({
    x: (index * 173 + 41) % 936,
    y: ((index * 67 + 19) % 198) + 6,
    size: index % 6 === 0 ? 3 : 2,
    twinkle: index % 5 === 0,
  }),
);

const CLOUDS: Array<{ x: number; y: number; scale: number; delay: number }> = [
  { x: 70, y: 78, scale: 1.25, delay: 0 },
  { x: 330, y: 128, scale: 0.85, delay: 1400 },
  { x: 545, y: 58, scale: 1.1, delay: 2800 },
  { x: 760, y: 116, scale: 0.95, delay: 4200 },
];

function CloudShape({ color }: { color: string }) {
  return (
    <g fill={color}>
      <rect x={0} y={8} width={62} height={10} />
      <rect x={10} y={2} width={30} height={8} />
      <rect x={26} y={0} width={20} height={10} />
      <rect x={44} y={5} width={28} height={9} />
      <rect x={8} y={18} width={44} height={4} opacity={0.55} />
    </g>
  );
}

function PixelSun({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g className="world-astro world-astro--sun" transform={`translate(${x} ${y})`} opacity={opacity}>
      <rect x={-46} y={-22} width={92} height={44} fill="#ffe08a" opacity={0.12} />
      <rect x={-22} y={-46} width={44} height={92} fill="#ffe08a" opacity={0.12} />
      <rect x={-34} y={-30} width={68} height={60} fill="#ffd45e" opacity={0.22} />
      <rect x={-24} y={-24} width={48} height={48} fill="#ffd45e" />
      <rect x={-30} y={-16} width={60} height={32} fill="#ffd45e" />
      <rect x={-16} y={-30} width={32} height={60} fill="#ffd45e" />
      <rect x={-18} y={-18} width={26} height={26} fill="#fff3c4" />
      <rect x={-10} y={-12} width={14} height={14} fill="#fffbe8" />
      <rect x={8} y={8} width={12} height={10} fill="#f3b94e" opacity={0.7} />
    </g>
  );
}

function PixelMoon({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g className="world-astro world-astro--moon" transform={`translate(${x} ${y})`} opacity={opacity}>
      <rect x={-34} y={-34} width={68} height={68} fill="#bcd7ff" opacity={0.08} />
      <rect x={-24} y={-24} width={48} height={48} fill="#bcd7ff" opacity={0.12} />
      <rect x={-8} y={-20} width={16} height={6} fill="#e8f1ff" />
      <rect x={-14} y={-14} width={14} height={6} fill="#e8f1ff" />
      <rect x={-20} y={-8} width={12} height={16} fill="#e8f1ff" />
      <rect x={-14} y={8} width={14} height={6} fill="#e8f1ff" />
      <rect x={-8} y={14} width={16} height={6} fill="#e8f1ff" />
      <rect x={-18} y={-8} width={4} height={8} fill="#f7fbff" />
      <rect x={-16} y={10} width={4} height={3} fill="#c7d8ef" />
      <rect x={-6} y={-16} width={4} height={3} fill="#c7d8ef" />
      <rect x={8} y={-18} width={3} height={3} fill="#e8f1ff" opacity={0.8} />
      <rect x={14} y={4} width={2} height={2} fill="#e8f1ff" opacity={0.7} />
    </g>
  );
}

function HallowRainbow({ daylight }: { daylight: number }) {
  const opacity = 0.07 + daylight * 0.13;
  const bands: Array<[string, number]> = [
    ['#ff9c9c', 0],
    ['#ffd479', 12],
    ['#a8f09a', 24],
    ['#8fd7f5', 36],
    ['#c9a6f5', 48],
  ];
  return (
    <g fill="none" opacity={opacity} strokeWidth={10}>
      {bands.map(([color, offset]) => (
        <path
          key={color}
          d={`M ${160 + offset} 292 Q 480 ${40 + offset} ${800 - offset} 292`}
          stroke={color}
        />
      ))}
    </g>
  );
}

export function SkyLayer({
  sky,
  biome,
  hideAstro = false,
  uid,
}: {
  sky: SkyState;
  biome: BiomeId;
  hideAstro?: boolean;
  uid: string;
}) {
  const gradientId = `world-sky-${uid}`;
  const sunX = 96 + sky.sun.x * 768;
  const sunY = HORIZON_Y - 8 - sky.sun.elevation * 226;
  const moonX = 96 + sky.moon.x * 768;
  const moonY = HORIZON_Y - 10 - sky.moon.elevation * 216;

  return (
    <g className="world-sky">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sky.top} />
          <stop offset="54%" stopColor={sky.middle} />
          <stop offset="100%" stopColor={sky.horizon} />
        </linearGradient>
      </defs>
      <rect width={SCENE_WIDTH} height={SCENE_HEIGHT} fill={`url(#${gradientId})`} />
      <rect
        width={SCENE_WIDTH}
        height={SCENE_HEIGHT}
        fill={sky.horizon}
        opacity={0.18 + sky.daylight * 0.12}
      />
      <rect y={230} width={SCENE_WIDTH} height={92} fill={sky.glow} opacity={0.18} />
      {sky.starsOpacity > 0.02 && (
        <g opacity={sky.starsOpacity}>
          {STARS.map((star, index) => (
            <rect
              key={`${star.x}-${star.y}`}
              x={star.x}
              y={star.y}
              width={star.size}
              height={star.size}
              fill={index % 4 === 0 ? '#fff2c6' : '#dceaff'}
              opacity={star.twinkle ? 0.9 : 0.62}
              className={star.twinkle ? 'world-star world-star--twinkle' : 'world-star'}
              style={star.twinkle ? { animationDelay: `${(index * 370) % 2600}ms` } : undefined}
            />
          ))}
        </g>
      )}
      {biome === 'hallow' && <HallowRainbow daylight={sky.daylight} />}
      {!hideAstro && <PixelSun x={sunX} y={sunY} opacity={sky.sun.opacity} />}
      {!hideAstro && <PixelMoon x={moonX} y={moonY} opacity={sky.moon.opacity} />}
      <g opacity={0.28 + sky.daylight * 0.46}>
        {CLOUDS.map((cloud) => (
          <g key={`${cloud.x}-${cloud.y}`} transform={`translate(${cloud.x} ${cloud.y})`}>
            <g
              className="world-cloud"
              style={{
                animationDelay: `${cloud.delay}ms`,
                animationDuration: `${42 + cloud.delay / 70}s`,
              }}
            >
              <g transform={`scale(${cloud.scale})`}>
                <CloudShape color={sky.cloud} />
              </g>
            </g>
          </g>
        ))}
      </g>
    </g>
  );
}

export function SceneNpc({
  npc,
  x,
  baseY,
  scale = 1.8,
  className,
}: {
  npc: NpcId;
  x: number;
  baseY: number;
  scale?: number;
  className?: string;
}) {
  const width = 28 * scale;
  const height = 34 * scale;
  return (
    <g
      className={`world-npc world-npc--${npc}${className ? ` ${className}` : ''}`}
      style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}
    >
      <NpcSprite npc={npc} x={x - width / 2} y={baseY - height + 3} width={width} height={height} />
    </g>
  );
}

export function Glow({
  x,
  y,
  size,
  color,
  opacity = 0.22,
  className,
}: {
  x: number;
  y: number;
  size: number;
  color: string;
  opacity?: number;
  className?: string;
}) {
  return (
    <g className={className ? `world-glow ${className}` : 'world-glow'}>
      <rect
        x={x - size / 2}
        y={y - size / 2}
        width={size}
        height={size}
        fill={color}
        opacity={opacity * 0.38}
      />
      <rect
        x={x - size * 0.32}
        y={y - size * 0.32}
        width={size * 0.64}
        height={size * 0.64}
        fill={color}
        opacity={opacity * 0.62}
      />
      <rect
        x={x - size * 0.16}
        y={y - size * 0.16}
        width={size * 0.32}
        height={size * 0.32}
        fill={color}
        opacity={opacity}
      />
    </g>
  );
}

export interface BlockPalette {
  topLight: string;
  topMid: string;
  topDark: string;
  dirt: string;
  dirtLight: string;
  dirtDark: string;
  speck?: string;
}

export function BlockGround({
  topY,
  palette,
  tile = 32,
  blade = true,
  topBand = 12,
}: {
  topY: number;
  palette: BlockPalette;
  tile?: number;
  blade?: boolean;
  topBand?: number;
}) {
  const cols = Math.ceil(SCENE_WIDTH / tile);
  const rowHeight = 28;
  const rows = Math.ceil((SCENE_HEIGHT - topY - topBand) / rowHeight);
  return (
    <g>
      <rect
        x={0}
        y={topY}
        width={SCENE_WIDTH}
        height={SCENE_HEIGHT - topY}
        fill={palette.dirt}
      />
      {Array.from({ length: rows }, (_, row) => {
        const y = topY + topBand + row * rowHeight;
        return (
          <g key={`row-${row}`}>
            {Array.from({ length: cols }, (_, col) => {
              const x = col * tile;
              const variant = (col * 5 + row * 7 + col * row) % 5;
              const fill =
                variant === 0
                  ? palette.dirtLight
                  : variant === 1
                    ? palette.dirtDark
                    : palette.dirt;
              return (
                <g key={`tile-${col}`}>
                  <rect x={x} y={y} width={tile} height={rowHeight} fill={fill} />
                  {(col + row) % 4 === 0 && (
                    <rect
                      x={x + 6 + ((col * 3 + row) % 12)}
                      y={y + 6 + ((col + row * 5) % 9)}
                      width={4}
                      height={4}
                      fill={palette.dirtDark}
                      opacity={0.6}
                    />
                  )}
                  {(col + row) % 5 === 1 && (
                    <rect
                      x={x + 18 - ((col + row) % 8)}
                      y={y + 14}
                      width={3}
                      height={3}
                      fill={palette.speck ?? palette.dirtLight}
                      opacity={0.45}
                    />
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
      {Array.from({ length: cols }, (_, col) => {
        const x = col * tile;
        const fill =
          col % 4 === 0
            ? palette.topLight
            : col % 3 === 0
              ? palette.topDark
              : palette.topMid;
        return (
          <g key={`top-${col}`}>
            <rect x={x} y={topY} width={tile} height={topBand} fill={fill} />
            <rect x={x} y={topY + topBand - 3} width={tile} height={3} fill={palette.topDark} />
            {(col * 3) % 5 < 2 && (
              <rect x={x + 4} y={topY} width={10} height={3} fill={palette.topLight} />
            )}
            {blade && col % 2 === 0 && (
              <>
                <rect
                  x={x + 5 + (col % 3) * 4}
                  y={topY - 4}
                  width={3}
                  height={4}
                  fill={palette.topMid}
                />
                {col % 4 === 0 && (
                  <rect
                    x={x + 14}
                    y={topY - 3}
                    width={2}
                    height={3}
                    fill={palette.topLight}
                  />
                )}
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}

export function OakTree({
  x,
  baseY,
  height,
  scale = 1,
  trunk = '#5b3c22',
  trunkLight = '#7f562e',
  trunkDark = '#382313',
  leaf = '#2f6f36',
  leafLight = '#4a9247',
  leafDark = '#1c4728',
  seed = 0,
}: {
  x: number;
  baseY: number;
  height: number;
  scale?: number;
  trunk?: string;
  trunkLight?: string;
  trunkDark?: string;
  leaf?: string;
  leafLight?: string;
  leafDark?: string;
  seed?: number;
}) {
  const trunkWidth = Math.max(10, Math.round(height * 0.09 * scale));
  const canopyTop = baseY - height;
  const canopyWidth = Math.max(84, Math.round(height * 0.66 * scale));
  const half = canopyWidth / 2;
  const sway = seed % 2 === 0 ? 0 : 10;
  return (
    <g>
      <rect
        x={x - trunkWidth / 2}
        y={canopyTop + height * 0.42}
        width={trunkWidth}
        height={height * 0.58}
        fill={trunkDark}
      />
      <rect
        x={x - trunkWidth / 2 + 2}
        y={canopyTop + height * 0.42}
        width={trunkWidth - 4}
        height={height * 0.56}
        fill={trunk}
      />
      <rect
        x={x - trunkWidth / 2 + 3}
        y={canopyTop + height * 0.43}
        width={3}
        height={height * 0.52}
        fill={trunkLight}
      />
      <rect
        x={x - trunkWidth / 2 - 12}
        y={baseY - 6}
        width={12}
        height={8}
        fill={trunkDark}
      />
      <rect x={x + trunkWidth / 2} y={baseY - 6} width={13} height={8} fill={trunkDark} />
      <rect
        x={x - half * 0.65 + sway}
        y={canopyTop + height * 0.24}
        width={half * 1.3}
        height={height * 0.2}
        fill={leafDark}
      />
      <rect
        x={x - half + sway}
        y={canopyTop + height * 0.34}
        width={canopyWidth}
        height={height * 0.24}
        fill={leafDark}
      />
      <rect
        x={x - half * 0.78 + sway}
        y={canopyTop + height * 0.18}
        width={half * 1.56}
        height={height * 0.2}
        fill={leaf}
      />
      <rect
        x={x - half * 0.96 + sway}
        y={canopyTop + height * 0.37}
        width={canopyWidth * 0.92}
        height={height * 0.16}
        fill={leaf}
      />
      <rect
        x={x - half * 0.5 + sway}
        y={canopyTop + height * 0.09}
        width={half}
        height={height * 0.17}
        fill={leaf}
      />
      <rect
        x={x - half * 0.72 + sway}
        y={canopyTop + height * 0.13}
        width={half * 0.55}
        height={height * 0.06}
        fill={leafLight}
      />
      <rect
        x={x - half * 0.86 + sway}
        y={canopyTop + height * 0.28}
        width={half * 0.36}
        height={height * 0.05}
        fill={leafLight}
      />
      <rect
        x={x + half * 0.15 + sway}
        y={canopyTop + height * 0.42}
        width={half * 0.42}
        height={height * 0.05}
        fill={leafLight}
        opacity={0.8}
      />
      <rect
        x={x - half * 0.45 + sway}
        y={canopyTop + height * 0.3}
        width={half * 0.18}
        height={height * 0.09}
        fill={leafDark}
        opacity={0.65}
      />
    </g>
  );
}

export function PineTree({
  x,
  baseY,
  height,
  tiers = 5,
  trunk = '#4b3322',
  needle = '#21493d',
  needleLight = '#356b58',
  snow,
}: {
  x: number;
  baseY: number;
  height: number;
  tiers?: number;
  trunk?: string;
  needle?: string;
  needleLight?: string;
  snow?: string;
}) {
  const trunkWidth = Math.max(6, Math.round(height * 0.06));
  const maxWidth = height * 0.54;
  const step = (height * 0.78) / tiers;
  return (
    <g>
      <rect x={x - trunkWidth / 2} y={baseY - height * 0.22} width={trunkWidth} height={height * 0.22} fill={trunk} />
      <rect x={x - trunkWidth / 2 + 2} y={baseY - height * 0.2} width={2} height={height * 0.18} fill="#6e4c2f" />
      {Array.from({ length: tiers }, (_, index) => {
        const fromBottom = index;
        const width = maxWidth * (1 - fromBottom / (tiers + 0.8));
        const y = baseY - height * 0.2 - fromBottom * step;
        const tierHeight = step * 1.35;
        return (
          <g key={`tier-${index}`}>
            <rect x={x - width / 2} y={y - tierHeight} width={width} height={tierHeight} fill={needle} />
            <rect x={x - width * 0.36} y={y - tierHeight - 2} width={width * 0.72} height={tierHeight * 0.55} fill={needle} />
            <rect x={x - width * 0.18} y={y - tierHeight - 4} width={width * 0.36} height={tierHeight * 0.3} fill={needle} />
            <rect x={x - width * 0.42} y={y - tierHeight + 2} width={width * 0.24} height={4} fill={needleLight} />
            <rect x={x - width * 0.28} y={y - tierHeight - 2} width={width * 0.2} height={3} fill={needleLight} opacity={0.8} />
            {snow && (
              <>
                <rect x={x - width * 0.34} y={y - tierHeight - 2} width={width * 0.68} height={4} fill={snow} />
                <rect x={x - width * 0.2} y={y - tierHeight - 4} width={width * 0.4} height={4} fill="#ffffff" opacity={0.8} />
              </>
            )}
          </g>
        );
      })}
      <rect x={x - 2} y={baseY - height * 0.22 - (tiers - 1) * step - step * 1.5} width={4} height={step * 1.3} fill={needle} />
    </g>
  );
}

export function PalmTree({
  x,
  baseY,
  height,
  lean = 1,
  trunk = '#7a5632',
  trunkLight = '#a57744',
  leaf = '#2f7c42',
  leafLight = '#58a85a',
  leafDark = '#1f5631',
  coconuts = true,
}: {
  x: number;
  baseY: number;
  height: number;
  lean?: number;
  trunk?: string;
  trunkLight?: string;
  leaf?: string;
  leafLight?: string;
  leafDark?: string;
  coconuts?: boolean;
}) {
  const segments = 8;
  const topX = x + lean * height * 0.22;
  const topY = baseY - height;
  return (
    <g>
      {Array.from({ length: segments }, (_, index) => {
        const t = index / (segments - 1);
        const sx = x + (topX - x) * t * t * 0.9;
        const sy = baseY - height * t;
        const width = 10 - t * 3;
        return (
          <g key={`trunk-${index}`}>
            <rect x={sx - width / 2} y={sy - height / segments - 2} width={width} height={height / segments + 4} fill={trunk} />
            <rect x={sx - width / 2 + 1} y={sy - height / segments - 1} width={2} height={height / segments} fill={trunkLight} />
            <rect x={sx + width / 2 - 2} y={sy - height / segments} width={2} height={height / segments} fill="#4f3520" />
          </g>
        );
      })}
      <g>
        <rect x={topX - 50} y={topY - 2} width={50} height={7} fill={leaf} />
        <rect x={topX - 72} y={topY + 4} width={30} height={7} fill={leafDark} />
        <rect x={topX + 0} y={topY - 2} width={50} height={7} fill={leaf} />
        <rect x={topX + 42} y={topY + 4} width={30} height={7} fill={leafDark} />
        <rect x={topX - 34} y={topY - 13} width={36} height={7} fill={leaf} />
        <rect x={topX - 52} y={topY - 18} width={24} height={7} fill={leafLight} />
        <rect x={topX - 2} y={topY - 13} width={36} height={7} fill={leaf} />
        <rect x={topX + 28} y={topY - 18} width={24} height={7} fill={leafLight} />
        <rect x={topX - 24} y={topY - 32} width={14} height={20} fill={leaf} />
        <rect x={topX - 30} y={topY - 26} width={12} height={12} fill={leafLight} />
        <rect x={topX + 10} y={topY - 32} width={14} height={20} fill={leaf} />
        <rect x={topX + 14} y={topY - 26} width={10} height={12} fill={leafLight} />
        <rect x={topX - 8} y={topY - 28} width={16} height={28} fill={leaf} />
        <rect x={topX - 4} y={topY - 26} width={6} height={24} fill={leafLight} opacity={0.8} />
        {coconuts && (
          <>
            <rect x={topX - 10} y={topY + 4} width={8} height={8} fill="#6b4a2a" />
            <rect x={topX + 4} y={topY + 2} width={8} height={8} fill="#5a3b20" />
          </>
        )}
      </g>
    </g>
  );
}

export function CrystalSpire({
  x,
  baseY,
  height,
  width = 26,
  color,
  colorLight,
  colorDark,
  glow = '#ffd6f5',
  seed = 0,
}: {
  x: number;
  baseY: number;
  height: number;
  width?: number;
  color: string;
  colorLight: string;
  colorDark: string;
  glow?: string;
  seed?: number;
}) {
  const steps = 6;
  const stepH = height / steps;
  const lean = seed % 2 === 0 ? 1 : -1;
  return (
    <g>
      <Glow x={x} y={baseY - height * 0.55} size={height * 1.15} color={glow} opacity={0.14} />
      {Array.from({ length: steps }, (_, index) => {
        const t = index / (steps - 1);
        const w = width * (1 - t * 0.72);
        const sx = x + lean * t * 5;
        const y = baseY - (index + 1) * stepH;
        return (
          <g key={`crystal-${index}`}>
            <rect x={sx - w / 2 - 2} y={y - 2} width={w + 4} height={stepH + 4} fill={colorDark} />
            <rect x={sx - w / 2} y={y} width={w} height={stepH + 1} fill={color} />
            <rect x={sx - w / 2} y={y} width={Math.max(3, w * 0.3)} height={stepH + 1} fill={colorLight} />
            <rect x={sx + w / 2 - Math.max(3, w * 0.24)} y={y} width={Math.max(3, w * 0.24)} height={stepH + 1} fill={colorDark} opacity={0.7} />
          </g>
        );
      })}
      <rect x={x - width * 0.65} y={baseY - 6} width={width * 0.55} height={10} fill={colorDark} />
      <rect x={x + width * 0.1} y={baseY - 4} width={width * 0.45} height={8} fill={color} />
      <rect x={x - 2 + lean * 3} y={baseY - height - 4} width={4} height={6} fill={colorLight} />
    </g>
  );
}

export function PixelFlower({
  x,
  y,
  petal,
  center = '#ffe08a',
  stem = '#3b7a36',
  size = 1,
}: {
  x: number;
  y: number;
  petal: string;
  center?: string;
  stem?: string;
  size?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <rect x={0} y={0} width={2} height={10} fill={stem} />
      <rect x={-4} y={4} width={4} height={2} fill={stem} />
      <rect x={-6} y={-2} width={5} height={5} fill={petal} />
      <rect x={2} y={-2} width={5} height={5} fill={petal} />
      <rect x={-2} y={-6} width={5} height={5} fill={petal} />
      <rect x={-2} y={2} width={5} height={5} fill={petal} />
      <rect x={0} y={-1} width={3} height={3} fill={center} />
    </g>
  );
}

export function PixelMushroom({
  x,
  y,
  cap,
  capLight,
  stem = '#e8dcc0',
  size = 1,
}: {
  x: number;
  y: number;
  cap: string;
  capLight: string;
  stem?: string;
  size?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <rect x={0} y={0} width={4} height={10} fill={stem} />
      <rect x={-5} y={-3} width={14} height={5} fill={cap} />
      <rect x={-3} y={-6} width={10} height={4} fill={cap} />
      <rect x={-1} y={-6} width={4} height={3} fill={capLight} />
      <rect x={-4} y={-2} width={3} height={2} fill={capLight} />
    </g>
  );
}

export function PixelChest({
  x,
  y,
  scale = 1,
  open = false,
}: {
  x: number;
  y: number;
  scale?: number;
  open?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={0} y={2} width={44} height={28} fill="#120d0a" />
      <rect x={2} y={4} width={40} height={24} fill="#70472a" />
      <rect x={2} y={18} width={40} height={10} fill="#56351e" />
      <rect x={4} y={20} width={36} height={2} fill="#8b5a2f" />
      <rect x={6} y={5} width={4} height={22} fill="#e0aa35" />
      <rect x={34} y={5} width={4} height={22} fill="#e0aa35" />
      <rect x={2} y={16} width={40} height={3} fill="#c48a23" />
      <rect x={19} y={15} width={7} height={8} fill="#ffe08a" />
      <rect x={21} y={18} width={3} height={3} fill="#6d4a16" />
      {open ? (
        <>
          <rect x={0} y={-15} width={44} height={15} fill="#120d0a" />
          <rect x={2} y={-13} width={40} height={11} fill="#8b5a2f" />
          <rect x={6} y={-12} width={4} height={10} fill="#e0aa35" />
          <rect x={34} y={-12} width={4} height={10} fill="#e0aa35" />
          <rect x={6} y={-6} width={32} height={5} fill="#ffe08a" opacity={0.7} />
        </>
      ) : (
        <>
          <rect x={2} y={0} width={40} height={8} fill="#8b5a2f" />
          <rect x={6} y={1} width={4} height={7} fill="#e0aa35" />
          <rect x={34} y={1} width={4} height={7} fill="#e0aa35" />
          <rect x={4} y={1} width={14} height={2} fill="#b57b45" />
        </>
      )}
    </g>
  );
}

export function Torch({
  x,
  y,
  scale = 1,
  className,
}: {
  x: number;
  y: number;
  scale?: number;
  className?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Glow x={0} y={-8} size={84} color="#ffc857" opacity={0.26} className={className} />
      <rect x={-2} y={-2} width={4} height={18} fill="#5b3a20" />
      <rect x={-1} y={0} width={2} height={14} fill="#8a5d31" />
      <rect x={-3} y={-8} width={6} height={7} fill="#c9782f" />
      <rect x={-2} y={-13} width={4} height={8} fill="#ff9f43" className="world-flame" />
      <rect x={-1} y={-12} width={2} height={5} fill="#ffe08a" className="world-flame world-flame--inner" />
      <rect x={-5} y={-5} width={10} height={10} fill="#ffd45e" opacity={0.14} className="world-flame-glow" />
    </g>
  );
}

export function DriftMotes({
  color,
  count = 10,
  yMin = 180,
  yMax = 390,
  className = 'world-mote',
  seed = 1,
}: {
  color: string;
  count?: number;
  yMin?: number;
  yMax?: number;
  className?: string;
  seed?: number;
}) {
  return (
    <g className={className}>
      {Array.from({ length: count }, (_, index) => {
        const x = (index * 149 + seed * 61) % 930 + 10;
        const y = yMin + ((index * 83 + seed * 37) % Math.max(1, yMax - yMin));
        const size = index % 4 === 0 ? 4 : 3;
        return (
          <rect
            key={`mote-${x}-${y}`}
            x={x}
            y={y}
            width={size}
            height={size}
            fill={color}
            opacity={0.55 + (index % 3) * 0.15}
            style={{
              animationDelay: `${(index * 470) % 4200}ms`,
              animationDuration: `${4800 + (index % 5) * 700}ms`,
            }}
          />
        );
      })}
    </g>
  );
}

export function FallingParticles({
  color,
  count = 14,
  colors,
  className = 'world-particle',
  seed = 1,
}: {
  color?: string;
  colors?: string[];
  count?: number;
  className?: string;
  seed?: number;
}) {
  return (
    <g className={className}>
      {Array.from({ length: count }, (_, index) => {
        const x = (index * 173 + seed * 97) % 940 + 6;
        const y = 20 + ((index * 61 + seed * 43) % 340);
        const fill = colors ? colors[index % colors.length]! : color!;
        const size = index % 5 === 0 ? 4 : 3;
        return (
          <rect
            key={`particle-${index}`}
            x={x}
            y={y}
            width={size}
            height={size}
            fill={fill}
            opacity={0.65}
            style={{
              animationDelay: `${(index * 510) % 5200}ms`,
              animationDuration: `${5400 + (index % 4) * 900}ms`,
            }}
          />
        );
      })}
    </g>
  );
}

export function CritterBunny({ x, baseY, scale = 1 }: { x: number; baseY: number; scale?: number }) {
  return (
    <g
      className="world-critter"
      style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}
    >
      <g transform={`translate(${x} ${baseY}) scale(${scale})`}>
        <rect x={0} y={-14} width={14} height={3} fill="#f2e8d4" />
        <rect x={-2} y={-8} width={3} height={6} fill="#d9c9aa" />
        <rect x={11} y={-8} width={3} height={6} fill="#d9c9aa" />
        <rect x={1} y={-16} width={12} height={11} fill="#f6efdf" />
        <rect x={3} y={-13} width={4} height={4} fill="#ffffff" />
        <rect x={9} y={-22} width={4} height={8} fill="#f6efdf" />
        <rect x={12} y={-23} width={4} height={9} fill="#e9dec7" />
        <rect x={10} y={-24} width={3} height={5} fill="#f6efdf" />
        <rect x={13} y={-24} width={3} height={5} fill="#f2e8d4" />
        <rect x={11} y={-15} width={2} height={2} fill="#2a1b12" />
        <rect x={-2} y={-11} width={4} height={4} fill="#fff8ea" />
      </g>
    </g>
  );
}

export function CritterCrab({ x, baseY, scale = 1 }: { x: number; baseY: number; scale?: number }) {
  return (
    <g
      className="world-critter world-critter--crab"
      style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}
    >
      <g transform={`translate(${x} ${baseY}) scale(${scale})`}>
        <rect x={2} y={-8} width={16} height={8} fill="#c94837" />
        <rect x={4} y={-10} width={12} height={3} fill="#eb7057" />
        <rect x={4} y={-4} width={3} height={6} fill="#9f3226" />
        <rect x={13} y={-4} width={3} height={6} fill="#9f3226" />
        <rect x={0} y={-12} width={5} height={5} fill="#d85b45" />
        <rect x={15} y={-12} width={5} height={5} fill="#d85b45" />
        <rect x={5} y={-13} width={2} height={3} fill="#fff4d8" />
        <rect x={13} y={-13} width={2} height={3} fill="#fff4d8" />
        <rect x={5} y={-13} width={1} height={2} fill="#1a1210" />
        <rect x={13} y={-13} width={1} height={2} fill="#1a1210" />
      </g>
    </g>
  );
}

export function CritterPenguin({ x, baseY, scale = 1 }: { x: number; baseY: number; scale?: number }) {
  return (
    <g
      className="world-critter world-critter--penguin"
      style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}
    >
      <g transform={`translate(${x} ${baseY}) scale(${scale})`}>
        <rect x={2} y={-24} width={16} height={22} fill="#1b2430" />
        <rect x={4} y={-22} width={12} height={15} fill="#f4f8fb" />
        <rect x={0} y={-18} width={3} height={12} fill="#1b2430" />
        <rect x={17} y={-18} width={3} height={12} fill="#1b2430" />
        <rect x={5} y={-12} width={3} height={3} fill="#1b2430" />
        <rect x={13} y={-12} width={3} height={3} fill="#1b2430" />
        <rect x={8} y={-10} width={5} height={3} fill="#f2a13b" />
        <rect x={3} y={-2} width={5} height={3} fill="#f2a13b" />
        <rect x={12} y={-2} width={5} height={3} fill="#f2a13b" />
      </g>
    </g>
  );
}

export function SceneLabel({ children }: { children: ReactNode }) {
  return <g className="world-scene-extra">{children}</g>;
}
