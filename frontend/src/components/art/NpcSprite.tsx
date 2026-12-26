import type { NpcId } from '../../world/world';

interface RProps {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  opacity?: number;
  className?: string;
}

function R({ x, y, w, h, fill, opacity, className }: RProps) {
  return <rect x={x} y={y} width={w} height={h} fill={fill} opacity={opacity} className={className} />;
}

const OUTLINE = '#140e0b';
const EYE_WHITE = '#fff4d8';

interface NpcStyle {
  skin: string;
  skinShade: string;
  hair: string;
  hairShade: string;
  cloth: string;
  clothLight: string;
  clothShade: string;
  pants: string;
  boot: string;
  accent: string;
}

const STYLES: Record<NpcId, NpcStyle> = {
  merchant: {
    skin: '#e7b488',
    skinShade: '#c68a62',
    hair: '#e8e1cf',
    hairShade: '#bdb5a0',
    cloth: '#3f6e30',
    clothLight: '#5b8f3f',
    clothShade: '#294b22',
    pants: '#4a3320',
    boot: '#3a2413',
    accent: '#e8b23a',
  },
  guide: {
    skin: '#e9b98d',
    skinShade: '#c88f65',
    hair: '#6b4424',
    hairShade: '#4a2d17',
    cloth: '#8a6538',
    clothLight: '#b1834d',
    clothShade: '#5c4122',
    pants: '#3c5272',
    boot: '#3a2818',
    accent: '#d6b06a',
  },
  nurse: {
    skin: '#f0c29a',
    skinShade: '#cf9671',
    hair: '#f1d27b',
    hairShade: '#c9a34a',
    cloth: '#f3efe4',
    clothLight: '#ffffff',
    clothShade: '#cdb9bf',
    pants: '#e6a4b5',
    boot: '#f4f0e6',
    accent: '#e06478',
  },
  armsDealer: {
    skin: '#dfa87e',
    skinShade: '#bd805b',
    hair: '#2f1d15',
    hairShade: '#1c110c',
    cloth: '#b33f35',
    clothLight: '#dc5d4c',
    clothShade: '#70241f',
    pants: '#3d2d29',
    boot: '#2a1c18',
    accent: '#e8b23a',
  },
  demolitionist: {
    skin: '#e2ab7e',
    skinShade: '#be8059',
    hair: '#d97b2f',
    hairShade: '#a9581c',
    cloth: '#b54832',
    clothLight: '#db6548',
    clothShade: '#722b1e',
    pants: '#3d4858',
    boot: '#33271f',
    accent: '#ff9a4d',
  },
  goblinTinkerer: {
    skin: '#84b75c',
    skinShade: '#5d8c3e',
    hair: '#2f3a2d',
    hairShade: '#1c241b',
    cloth: '#5e4b3d',
    clothLight: '#806954',
    clothShade: '#382c24',
    pants: '#39342e',
    boot: '#2a231d',
    accent: '#f0cb57',
  },
  dryad: {
    skin: '#c4e4ad',
    skinShade: '#9bc383',
    hair: '#e9809f',
    hairShade: '#bf5677',
    cloth: '#4d893d',
    clothLight: '#7ac35a',
    clothShade: '#2e5927',
    pants: '#457a37',
    boot: '#5f9d47',
    accent: '#f5d462',
  },
  wizard: {
    skin: '#e7b98e',
    skinShade: '#c38e67',
    hair: '#e8e1cf',
    hairShade: '#b9b09b',
    cloth: '#3d5fa8',
    clothLight: '#6488da',
    clothShade: '#263a70',
    pants: '#2f4a86',
    boot: '#253159',
    accent: '#8fd0e6',
  },
  mechanic: {
    skin: '#e6b58a',
    skinShade: '#c38c63',
    hair: '#c9652f',
    hairShade: '#98441c',
    cloth: '#6c7a85',
    clothLight: '#98a7b1',
    clothShade: '#465158',
    pants: '#3d4a59',
    boot: '#2c2724',
    accent: '#f2a33c',
  },
  clothier: {
    skin: '#d8ad88',
    skinShade: '#b48764',
    hair: '#cac4b4',
    hairShade: '#9c9587',
    cloth: '#4b3657',
    clothLight: '#6f507f',
    clothShade: '#2f2039',
    pants: '#3b2b45',
    boot: '#261a2c',
    accent: '#b990d0',
  },
  travelingMerchant: {
    skin: '#dba47a',
    skinShade: '#b97e56',
    hair: '#32231b',
    hairShade: '#1e140f',
    cloth: '#7e3a8d',
    clothLight: '#b560c5',
    clothShade: '#4c2258',
    pants: '#393e67',
    boot: '#31261f',
    accent: '#f2c14e',
  },
  angler: {
    skin: '#ecbb8f',
    skinShade: '#c99166',
    hair: '#5c3c24',
    hairShade: '#3d2716',
    cloth: '#e8c23c',
    clothLight: '#ffe56e',
    clothShade: '#a17b1f',
    pants: '#3d7fa8',
    boot: '#7a5a2c',
    accent: '#3d7fa8',
  },
};

function BaseBody({ style, coat = false }: { style: NpcStyle; coat?: boolean }) {
  return (
    <>
      <R x={5} y={31} w={14} h={2} fill="#080a10" opacity={0.55} />
      <R x={8} y={23} w={4} h={8} fill={OUTLINE} />
      <R x={13} y={23} w={4} h={8} fill={OUTLINE} />
      <R x={9} y={23} w={2} h={5} fill={style.pants} />
      <R x={14} y={23} w={2} h={5} fill={style.pants} />
      <R x={8} y={28} w={5} h={3} fill={style.boot} />
      <R x={13} y={28} w={5} h={3} fill={style.boot} />
      <R x={9} y={28} w={2} h={1} fill={style.clothShade} opacity={0.35} />
      <R x={3} y={15} w={4} h={9} fill={OUTLINE} />
      <R x={17} y={15} w={4} h={9} fill={OUTLINE} />
      <R x={4} y={16} w={2} h={6} fill={style.cloth} />
      <R x={18} y={16} w={2} h={6} fill={style.clothShade} />
      <R x={4} y={22} w={2} h={3} fill={style.skin} />
      <R x={18} y={22} w={2} h={3} fill={style.skinShade} />
      <R x={6} y={14} w={12} h={10} fill={OUTLINE} />
      <R x={7} y={15} w={10} h={8} fill={style.cloth} />
      <R x={7} y={15} w={2} h={7} fill={style.clothLight} />
      <R x={15} y={15} w={2} h={8} fill={style.clothShade} />
      {coat && <R x={6} y={22} w={12} h={4} fill={style.cloth} />}
      {coat && <R x={7} y={26} w={10} h={1} fill={style.clothShade} />}
      <R x={7} y={21} w={10} h={2} fill={OUTLINE} />
      <R x={11} y={21} w={2} h={2} fill={style.accent} />
    </>
  );
}

function BaseHead({ style, hair = true }: { style: NpcStyle; hair?: boolean }) {
  return (
    <>
      <R x={6} y={6} w={12} h={10} fill={OUTLINE} />
      <R x={7} y={7} w={10} h={8} fill={style.skin} />
      <R x={14} y={7} w={3} h={8} fill={style.skinShade} />
      {hair && (
        <>
          <R x={7} y={6} w={10} h={2} fill={style.hair} />
          <R x={7} y={8} w={2} h={3} fill={style.hair} />
          <R x={15} y={8} w={2} h={3} fill={style.hairShade} />
          <R x={9} y={6} w={4} h={1} fill={style.hairShade} opacity={0.65} />
        </>
      )}
      <R x={9} y={10} w={2} h={2} fill={OUTLINE} />
      <R x={14} y={10} w={2} h={2} fill={OUTLINE} />
      <R x={9} y={10} w={1} h={1} fill={EYE_WHITE} />
      <R x={14} y={10} w={1} h={1} fill={EYE_WHITE} />
      <R x={12} y={11} w={1} h={2} fill={style.skinShade} />
      <R x={11} y={13} w={2} h={1} fill="#5b362b" />
    </>
  );
}

function WhiteBeard({ style }: { style: NpcStyle }) {
  return (
    <>
      <R x={7} y={12} w={10} h={4} fill={style.hair} />
      <R x={8} y={15} w={8} h={2} fill={style.hairShade} />
      <R x={9} y={17} w={6} h={2} fill={style.hair} />
      <R x={10} y={19} w={4} h={2} fill={style.hairShade} />
      <R x={10} y={12} w={5} h={1} fill="#fff8e8" />
      <R x={11} y={13} w={3} h={1} fill={style.skinShade} />
    </>
  );
}

function Backpack({
  style,
  side = 'left',
  sack = false,
}: {
  style: NpcStyle;
  side?: 'left' | 'right';
  sack?: boolean;
}) {
  const x = side === 'left' ? 1 : 19;
  const body = sack ? '#b4945d' : '#6b4b2c';
  const light = sack ? '#d3b77d' : '#8a653e';
  const dark = sack ? '#7e6338' : '#47301b';
  return (
    <>
      <R x={x} y={13} w={5} h={12} fill={OUTLINE} />
      <R x={x + 1} y={14} w={3} h={10} fill={body} />
      <R x={x + 1} y={14} w={1} h={9} fill={light} />
      <R x={x + 3} y={15} w={1} h={9} fill={dark} />
      <R x={x} y={12} w={5} h={2} fill={style.accent} />
      <R x={x + 1} y={11} w={3} h={1} fill={OUTLINE} />
      {sack && <R x={x + 1} y={17} w={2} h={2} fill={style.accent} />}
    </>
  );
}

function Lantern({ glowing = true }: { glowing?: boolean }) {
  return (
    <>
      {glowing && <R x={20} y={24} w={6} h={10} fill="#ffd45e" opacity={0.12} className="npc-glow" />}
      <R x={22} y={21} w={1} h={3} fill="#8a5e22" />
      <R x={20} y={23} w={5} h={2} fill="#6b4c1c" />
      <R x={21} y={25} w={3} h={4} fill="#ffd45e" />
      <R x={22} y={26} w={1} h={2} fill="#fff3c4" />
      <R x={20} y={29} w={5} h={1} fill="#6b4c1c" />
    </>
  );
}

function Wrench({ accent }: { accent: string }) {
  return (
    <>
      <R x={21} y={18} w={1} h={9} fill={accent} />
      <R x={20} y={17} w={3} h={2} fill={accent} />
      <R x={20} y={16} w={1} h={1} fill={accent} />
      <R x={22} y={16} w={1} h={1} fill={accent} />
    </>
  );
}

function FishingRod() {
  return (
    <>
      <R x={21} y={19} w={1} h={8} fill="#5d3d22" />
      <R x={22} y={16} w={1} h={4} fill="#7a532d" />
      <R x={23} y={13} w={1} h={4} fill="#9c7040" />
      <R x={24} y={10} w={1} h={4} fill="#c1975b" />
      <R x={25} y={7} w={1} h={4} fill="#d8b276" />
      <R x={26} y={7} w={1} h={19} fill="#d8e8ef" opacity={0.65} />
      <R x={25} y={26} w={2} h={2} fill="#e05845" />
      <R x={25} y={28} w={1} h={1} fill="#f4efe2" />
    </>
  );
}

function Dynamite() {
  return (
    <>
      <R x={21} y={20} w={3} h={7} fill="#b54832" />
      <R x={22} y={20} w={1} h={7} fill="#e06b50" />
      <R x={21} y={22} w={3} h={1} fill="#f0d7b0" />
      <R x={22} y={18} w={1} h={2} fill="#d8c698" />
      <R x={23} y={17} w={1} h={1} fill="#ffe08a" />
    </>
  );
}

function Staff() {
  return (
    <>
      <R x={21} y={9} w={1} h={21} fill="#7a532d" />
      <R x={22} y={12} w={1} h={18} fill="#5a3a1e" />
      <R x={20} y={6} w={4} h={4} fill="#1c3b57" />
      <R x={21} y={7} w={2} h={2} fill="#8fd0e6" />
      <R x={21} y={5} w={2} h={1} fill="#d6f4ff" />
    </>
  );
}

interface NpcSpriteProps {
  npc: NpcId;
  className?: string;
  x?: number;
  y?: number;
  width?: number | string;
  height?: number | string;
}

export function NpcSprite({ npc, className, x, y, width, height }: NpcSpriteProps) {
  const style = STYLES[npc];
  const classes = `npc-sprite npc-sprite--${npc}${className ? ` ${className}` : ''}`;

  return (
    <svg
      className={classes}
      x={x}
      y={y}
      width={width ?? '100%'}
      height={height}
      viewBox="0 0 28 34"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      data-npc={npc}
    >
      {npc === 'merchant' && (
        <>
          <Backpack style={style} side="left" />
          <BaseBody style={style} />
          <BaseHead style={style} hair={false} />
          <R x={5} y={4} w={14} h={5} fill={OUTLINE} />
          <R x={6} y={5} w={12} h={3} fill={style.cloth} />
          <R x={7} y={5} w={5} h={1} fill={style.clothLight} />
          <R x={15} y={5} w={3} h={3} fill={style.clothShade} />
          <R x={5} y={8} w={14} h={2} fill={style.clothShade} />
          <R x={5} y={9} w={2} h={5} fill={style.cloth} />
          <R x={17} y={9} w={2} h={5} fill={style.clothShade} />
          <R x={7} y={8} w={2} h={2} fill={style.hair} />
          <R x={15} y={8} w={2} h={2} fill={style.hairShade} />
          <WhiteBeard style={style} />
          <Lantern />
        </>
      )}

      {npc === 'guide' && (
        <>
          <R x={1} y={17} w={5} h={7} fill={OUTLINE} />
          <R x={2} y={18} w={3} h={5} fill="#6b4b2c" />
          <R x={2} y={18} w={1} h={4} fill="#8a653e" />
          <BaseBody style={style} />
          <R x={7} y={15} w={10} h={2} fill={style.accent} />
          <R x={8} y={17} w={2} h={5} fill={style.clothLight} opacity={0.6} />
          <BaseHead style={style} />
          <R x={8} y={5} w={8} h={2} fill={style.hair} />
          <R x={10} y={4} w={4} h={2} fill={style.hairShade} />
          <R x={8} y={7} w={2} h={2} fill={style.hairShade} />
          <R x={20} y={19} w={3} h={5} fill="#e8d8a8" />
          <R x={21} y={18} w={1} h={2} fill="#f6efd8" />
          <R x={20} y={21} w={3} h={1} fill="#b89f69" />
        </>
      )}

      {npc === 'nurse' && (
        <>
          <BaseBody style={style} coat />
          <R x={6} y={22} w={12} h={4} fill={style.pants} />
          <R x={6} y={25} w={12} h={1} fill={style.clothShade} />
          <R x={7} y={15} w={8} h={2} fill={style.accent} opacity={0.85} />
          <BaseHead style={style} />
          <R x={9} y={3} w={6} h={3} fill={style.hair} />
          <R x={10} y={2} w={4} h={1} fill={style.hairShade} />
          <R x={7} y={5} w={10} h={3} fill={style.clothLight} />
          <R x={7} y={5} w={10} h={1} fill={style.accent} />
          <R x={11} y={6} w={2} h={1} fill={style.accent} />
          <R x={12} y={5} w={1} h={3} fill={style.accent} />
          <R x={20} y={21} w={4} h={5} fill={style.cloth} />
          <R x={21} y={22} w={2} h={1} fill={style.accent} />
          <R x={22} y={21} w={1} h={3} fill={style.accent} />
        </>
      )}

      {npc === 'armsDealer' && (
        <>
          <BaseBody style={style} />
          <R x={11} y={15} w={2} h={6} fill="#e9d5b7" />
          <R x={7} y={15} w={2} h={7} fill={style.clothShade} />
          <R x={7} y={17} w={6} h={1} fill={style.accent} />
          <R x={12} y={18} w={3} h={1} fill={style.accent} />
          <R x={14} y={19} w={2} h={1} fill={style.accent} />
          <BaseHead style={style} />
          <R x={8} y={12} w={3} h={1} fill={style.hairShade} />
          <R x={13} y={12} w={3} h={1} fill={style.hairShade} />
          <R x={10} y={9} w={4} h={1} fill={style.hairShade} />
          <R x={18} y={23} w={2} h={6} fill="#4a3426" />
          <R x={19} y={21} w={2} h={3} fill={style.accent} />
        </>
      )}

      {npc === 'demolitionist' && (
        <>
          <BaseBody style={style} />
          <R x={7} y={16} w={10} h={6} fill={style.pants} />
          <R x={8} y={16} w={1} h={4} fill={style.clothLight} />
          <R x={15} y={16} w={1} h={4} fill={style.clothShade} />
          <BaseHead style={style} hair={false} />
          <R x={5} y={4} w={14} h={5} fill={OUTLINE} />
          <R x={6} y={5} w={12} h={3} fill="#7d8a92" />
          <R x={7} y={5} w={5} h={1} fill="#bdc9ce" />
          <R x={15} y={6} w={3} h={2} fill="#566269" />
          <R x={5} y={8} w={16} h={2} fill="#5a666d" />
          <R x={11} y={2} w={2} h={3} fill="#8a5e22" />
          <R x={11} y={1} w={2} h={1} fill="#ffd45e" className="npc-candle" />
          <R x={7} y={12} w={10} h={4} fill={style.hair} />
          <R x={8} y={15} w={8} h={3} fill={style.hairShade} />
          <R x={10} y={18} w={4} h={2} fill={style.hair} />
          <R x={10} y={12} w={5} h={1} fill="#ffad66" />
          <R x={11} y={13} w={3} h={1} fill={style.skinShade} />
          <Dynamite />
        </>
      )}

      {npc === 'goblinTinkerer' && (
        <>
          <BaseBody style={style} />
          <R x={4} y={9} w={3} h={2} fill={style.skin} />
          <R x={4} y={9} w={1} h={1} fill={style.skinShade} />
          <R x={17} y={9} w={3} h={2} fill={style.skinShade} />
          <BaseHead style={style} hair={false} />
          <R x={7} y={5} w={10} h={2} fill={style.hair} />
          <R x={9} y={4} w={2} h={1} fill={style.hair} />
          <R x={14} y={4} w={2} h={1} fill={style.hairShade} />
          <R x={8} y={7} w={8} h={2} fill={style.hairShade} />
          <R x={6} y={6} w={4} h={4} fill={OUTLINE} />
          <R x={14} y={6} w={4} h={4} fill={OUTLINE} />
          <R x={7} y={7} w={2} h={2} fill="#8fd0e6" />
          <R x={15} y={7} w={2} h={2} fill="#8fd0e6" />
          <R x={10} y={7} w={4} h={1} fill="#6c7a85" />
          <R x={9} y={12} w={2} h={1} fill="#f4efe2" />
          <Wrench accent={style.accent} />
        </>
      )}

      {npc === 'dryad' && (
        <>
          <R x={4} y={7} w={14} h={15} fill={OUTLINE} opacity={0.65} />
          <R x={5} y={8} w={12} h={13} fill={style.hair} />
          <R x={6} y={9} w={3} h={11} fill={style.hairShade} />
          <R x={15} y={10} w={2} h={9} fill="#f5a4bb" opacity={0.55} />
          <BaseBody style={style} coat />
          <R x={6} y={22} w={12} h={3} fill={style.clothLight} />
          <R x={8} y={22} w={2} h={4} fill={style.cloth} />
          <R x={13} y={22} w={2} h={4} fill={style.clothShade} />
          <R x={7} y={15} w={2} h={4} fill={style.clothLight} />
          <R x={15} y={16} w={2} h={3} fill={style.clothShade} />
          <BaseHead style={style} hair={false} />
          <R x={7} y={6} w={10} h={2} fill={style.hair} />
          <R x={8} y={5} w={8} h={1} fill={style.hairShade} />
          <R x={8} y={4} w={2} h={2} fill={style.clothLight} />
          <R x={10} y={3} w={2} h={2} fill={style.cloth} />
          <R x={13} y={3} w={2} h={2} fill={style.clothShade} />
          <R x={15} y={4} w={2} h={2} fill={style.clothLight} />
          <R x={11} y={3} w={1} h={1} fill={style.accent} />
          <R x={21} y={20} w={3} h={3} fill={style.clothLight} />
          <R x={22} y={19} w={1} h={1} fill={style.accent} />
        </>
      )}

      {npc === 'wizard' && (
        <>
          <BaseBody style={style} coat />
          <R x={7} y={15} w={2} h={2} fill={style.accent} />
          <R x={7} y={22} w={10} h={1} fill={style.accent} />
          <R x={8} y={15} w={8} h={2} fill={style.clothLight} opacity={0.5} />
          <BaseHead style={style} hair={false} />
          <WhiteBeard style={style} />
          <R x={4} y={8} w={16} h={2} fill={OUTLINE} />
          <R x={5} y={8} w={14} h={1} fill={style.clothShade} />
          <R x={6} y={6} w={12} h={2} fill={style.cloth} />
          <R x={7} y={5} w={10} h={1} fill={style.cloth} />
          <R x={8} y={4} w={8} h={1} fill={style.cloth} />
          <R x={9} y={3} w={6} h={1} fill={style.clothLight} />
          <R x={10} y={2} w={4} h={1} fill={style.cloth} />
          <R x={11} y={1} w={2} h={1} fill={style.clothShade} />
          <R x={13} y={4} w={2} h={2} fill={style.accent} />
          <R x={8} y={7} w={12} h={1} fill={style.accent} opacity={0.8} />
          <Staff />
        </>
      )}

      {npc === 'mechanic' && (
        <>
          <BaseBody style={style} />
          <R x={16} y={6} w={4} h={6} fill={style.hair} />
          <R x={19} y={10} w={2} h={4} fill={style.hairShade} />
          <R x={7} y={16} w={2} h={6} fill={style.accent} />
          <R x={15} y={16} w={2} h={4} fill={style.clothShade} />
          <R x={9} y={18} w={6} h={4} fill={style.clothLight} />
          <R x={10} y={19} w={4} h={2} fill={style.clothShade} />
          <BaseHead style={style} hair={false} />
          <R x={7} y={6} w={10} h={2} fill={style.hair} />
          <R x={8} y={5} w={8} h={1} fill={style.hairShade} />
          <R x={7} y={7} w={10} h={2} fill="#5a3f2b" />
          <R x={8} y={5} w={4} h={3} fill={OUTLINE} />
          <R x={13} y={5} w={4} h={3} fill={OUTLINE} />
          <R x={9} y={6} w={2} h={2} fill="#8fd0e6" />
          <R x={14} y={6} w={2} h={2} fill="#8fd0e6" />
          <Wrench accent={style.accent} />
        </>
      )}

      {npc === 'clothier' && (
        <>
          <BaseBody style={style} coat />
          <R x={10} y={15} w={4} h={3} fill="#d8cbb5" />
          <R x={11} y={18} w={2} h={1} fill="#d8cbb5" />
          <R x={7} y={16} w={2} h={7} fill={style.clothLight} />
          <BaseHead style={style} hair={false} />
          <R x={7} y={9} w={2} h={4} fill={style.hair} />
          <R x={15} y={9} w={2} h={4} fill={style.hairShade} />
          <R x={8} y={12} w={4} h={1} fill={style.hairShade} />
          <R x={13} y={12} w={3} h={1} fill={style.hairShade} />
          <R x={7} y={3} w={10} h={6} fill={OUTLINE} />
          <R x={8} y={3} w={8} h={5} fill={style.clothShade} />
          <R x={8} y={6} w={8} h={1} fill={style.accent} />
          <R x={9} y={4} w={2} h={2} fill={style.clothLight} opacity={0.6} />
          <R x={5} y={8} w={14} h={2} fill={OUTLINE} />
          <R x={6} y={8} w={12} h={1} fill={style.cloth} />
          <R x={21} y={11} w={1} h={19} fill="#6b4b2c" />
          <R x={20} y={10} w={3} h={2} fill={style.accent} />
        </>
      )}

      {npc === 'travelingMerchant' && (
        <>
          <Backpack style={style} side="left" sack />
          <BaseBody style={style} coat />
          <R x={7} y={15} w={10} h={2} fill={style.accent} />
          <R x={7} y={22} w={10} h={1} fill={style.accent} opacity={0.85} />
          <R x={9} y={17} w={2} h={4} fill={style.clothLight} />
          <BaseHead style={style} hair={false} />
          <R x={5} y={4} w={14} h={5} fill={OUTLINE} />
          <R x={6} y={5} w={12} h={3} fill={style.clothLight} />
          <R x={7} y={4} w={10} h={1} fill={style.accent} />
          <R x={8} y={7} w={3} h={1} fill={style.cloth} />
          <R x={13} y={7} w={4} h={1} fill={style.clothShade} />
          <R x={16} y={2} w={1} h={4} fill={style.accent} />
          <R x={17} y={1} w={2} h={2} fill={style.clothLight} />
          <R x={18} y={3} w={1} h={2} fill={style.accent} />
          <R x={7} y={12} w={10} h={4} fill={style.hair} />
          <R x={8} y={15} w={8} h={3} fill={style.hairShade} />
          <R x={10} y={18} w={4} h={2} fill={style.hair} />
          <R x={10} y={12} w={5} h={1} fill="#493326" />
          <R x={21} y={21} w={4} h={6} fill="#b4945d" />
          <R x={22} y={22} w={2} h={1} fill={style.accent} />
          <R x={22} y={24} w={2} h={2} fill="#7e6338" />
        </>
      )}

      {npc === 'angler' && (
        <>
          <BaseBody style={style} />
          <R x={7} y={15} w={2} h={6} fill={style.clothLight} />
          <R x={11} y={15} w={2} h={5} fill="#b98f24" />
          <BaseHead style={style} />
          <R x={5} y={4} w={14} h={4} fill={OUTLINE} />
          <R x={6} y={5} w={12} h={3} fill={style.cloth} />
          <R x={7} y={5} w={5} h={1} fill={style.clothLight} />
          <R x={3} y={8} w={18} h={2} fill={OUTLINE} />
          <R x={4} y={8} w={16} h={1} fill={style.clothShade} />
          <R x={8} y={9} w={2} h={2} fill={style.hair} />
          <FishingRod />
          <R x={19} y={28} w={5} h={4} fill={OUTLINE} />
          <R x={20} y={28} w={3} h={3} fill={style.accent} />
          <R x={20} y={28} w={3} h={1} fill={style.clothLight} opacity={0.6} />
        </>
      )}
    </svg>
  );
}
