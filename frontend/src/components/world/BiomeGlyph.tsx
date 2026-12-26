import type { BiomeId } from '../../world/world';

export function BiomeGlyph({ biome, className }: { biome: BiomeId; className?: string }) {
  return (
    <svg
      className={`biome-glyph biome-glyph--${biome}${className ? ` ${className}` : ''}`}
      viewBox="0 0 16 16"
      width={16}
      height={16}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {biome === 'forest' && (
        <>
          <rect x={1} y={9} width={14} height={5} fill="#3f6e30" />
          <rect x={2} y={9} width={12} height={2} fill="#78b34c" />
          <rect x={7} y={9} width={2} height={6} fill="#6e4928" />
          <rect x={5} y={2} width={6} height={2} fill="#4b8f3e" />
          <rect x={3} y={4} width={10} height={3} fill="#3f7c36" />
          <rect x={2} y={7} width={12} height={2} fill="#2d6029" />
          <rect x={5} y={3} width={3} height={2} fill="#7cc45a" />
        </>
      )}
      {biome === 'corruption' && (
        <>
          <rect x={1} y={11} width={14} height={4} fill="#35264d" />
          <rect x={2} y={11} width={12} height={2} fill="#7d51a8" />
          <rect x={4} y={4} width={2} height={9} fill="#3d2b55" />
          <rect x={6} y={6} width={2} height={7} fill="#2c1e41" />
          <rect x={8} y={3} width={2} height={10} fill="#3d2b55" />
          <rect x={10} y={5} width={2} height={8} fill="#2c1e41" />
          <rect x={7} y={8} width={6} height={2} fill="#4e356e" />
          <rect x={12} y={7} width={2} height={2} fill="#b486e8" />
          <rect x={3} y={8} width={4} height={2} fill="#4e356e" />
          <rect x={6} y={1} width={8} height={3} fill="#5b3b7d" />
        </>
      )}
      {biome === 'crimson' && (
        <>
          <rect x={1} y={12} width={14} height={3} fill="#5e1f24" />
          <rect x={2} y={12} width={12} height={1} fill="#d45653" />
          <rect x={4} y={3} width={3} height={3} fill="#c7333e" />
          <rect x={9} y={3} width={3} height={3} fill="#c7333e" />
          <rect x={3} y={5} width={10} height={4} fill="#d6494b" />
          <rect x={4} y={8} width={8} height={2} fill="#b2323c" />
          <rect x={6} y={10} width={4} height={2} fill="#8c2530" />
          <rect x={5} y={5} width={3} height={2} fill="#ff8d84" />
        </>
      )}
      {biome === 'hallow' && (
        <>
          <rect x={1} y={12} width={14} height={3} fill="#6f5b91" />
          <rect x={2} y={12} width={12} height={1} fill="#f4c4e6" />
          <rect x={7} y={1} width={2} height={12} fill="#9fe3f2" />
          <rect x={4} y={4} width={8} height={2} fill="#f4a7dd" />
          <rect x={5} y={6} width={6} height={2} fill="#cba9f5" />
          <rect x={6} y={8} width={4} height={3} fill="#9fe3f2" />
          <rect x={7} y={3} width={2} height={4} fill="#ffffff" />
          <rect x={2} y={5} width={2} height={2} fill="#ffe8a1" />
          <rect x={12} y={8} width={2} height={2} fill="#ffe8a1" />
        </>
      )}
      {biome === 'jungle' && (
        <>
          <rect x={1} y={11} width={14} height={4} fill="#3f6b2d" />
          <rect x={2} y={11} width={12} height={1} fill="#7bb34c" />
          <rect x={6} y={6} width={4} height={8} fill="#2c5c2b" />
          <rect x={2} y={4} width={6} height={3} fill="#4e9a4e" />
          <rect x={8} y={3} width={6} height={3} fill="#62b35c" />
          <rect x={4} y={2} width={4} height={3} fill="#8ccf68" />
          <rect x={11} y={7} width={3} height={3} fill="#f08a9f" />
          <rect x={2} y={8} width={3} height={3} fill="#f6d55c" />
        </>
      )}
      {biome === 'desert' && (
        <>
          <rect x={1} y={11} width={14} height={4} fill="#c79d58" />
          <rect x={2} y={11} width={12} height={2} fill="#f0d188" />
          <rect x={6} y={4} width={3} height={10} fill="#4c8a43" />
          <rect x={3} y={7} width={3} height={2} fill="#4c8a43" />
          <rect x={3} y={5} width={2} height={4} fill="#3f7d3c" />
          <rect x={10} y={7} width={3} height={2} fill="#4c8a43" />
          <rect x={11} y={6} width={2} height={3} fill="#3f7d3c" />
          <rect x={1} y={2} width={4} height={4} fill="#ffd45e" />
          <rect x={2} y={1} width={2} height={6} fill="#ffe89c" />
        </>
      )}
      {biome === 'snow' && (
        <>
          <rect x={1} y={12} width={14} height={3} fill="#9dbdd2" />
          <rect x={2} y={12} width={12} height={1} fill="#ffffff" />
          <rect x={7} y={5} width={2} height={7} fill="#4f3a2a" />
          <rect x={4} y={6} width={8} height={2} fill="#2f5c7a" />
          <rect x={3} y={8} width={10} height={2} fill="#3f7796" />
          <rect x={5} y={3} width={6} height={3} fill="#bfe6f7" />
          <rect x={7} y={1} width={2} height={4} fill="#e8fbff" />
          <rect x={1} y={4} width={4} height={2} fill="#d8f2fb" />
          <rect x={11} y={4} width={4} height={2} fill="#d8f2fb" />
        </>
      )}
      {biome === 'ocean' && (
        <>
          <rect x={1} y={9} width={14} height={6} fill="#1f6c9b" />
          <rect x={1} y={9} width={14} height={2} fill="#73c9e2" />
          <rect x={2} y={11} width={6} height={2} fill="#4fa6c8" />
          <rect x={8} y={12} width={6} height={2} fill="#8fd9ec" />
          <rect x={5} y={3} width={2} height={7} fill="#8a5f36" />
          <rect x={2} y={3} width={4} height={2} fill="#3f8f4a" />
          <rect x={7} y={2} width={5} height={2} fill="#58a85a" />
          <rect x={10} y={4} width={4} height={2} fill="#2f7c42" />
          <rect x={11} y={1} width={3} height={2} fill="#7cc45a" />
        </>
      )}
      {biome === 'caverns' && (
        <>
          <rect x={1} y={1} width={14} height={5} fill="#2a2438" />
          <rect x={2} y={6} width={3} height={5} fill="#2a2438" />
          <rect x={11} y={6} width={3} height={4} fill="#2a2438" />
          <rect x={1} y={12} width={14} height={3} fill="#3a3449" />
          <rect x={2} y={12} width={12} height={1} fill="#6c6484" />
          <rect x={6} y={6} width={4} height={7} fill="#f3b85b" />
          <rect x={5} y={7} width={6} height={3} fill="#ffd166" />
          <rect x={7} y={5} width={2} height={8} fill="#fff1c2" />
          <rect x={4} y={4} width={2} height={2} fill="#8fd0e6" />
          <rect x={10} y={3} width={2} height={2} fill="#8fd0e6" />
        </>
      )}
    </svg>
  );
}
