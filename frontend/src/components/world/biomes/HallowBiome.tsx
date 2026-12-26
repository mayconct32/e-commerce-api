import {
  BlockGround,
  CrystalSpire,
  DriftMotes,
  Glow,
  OakTree,
  PixelFlower,
  SceneNpc,
} from '../sceneKit';

function PrismShrine() {
  return (
    <g>
      <rect x={610} y={342} width={236} height={12} fill="#190f29" opacity={0.4} />
      {/* Fundação de pearlstone */}
      <rect x={630} y={318} width={194} height={28} fill="#2d2145" />
      {Array.from({ length: 7 }, (_, index) => (
        <g key={`pearl-${index}`}>
          <rect
            x={634 + index * 27}
            y={321 + (index % 2) * 9}
            width={24}
            height={9}
            fill={index % 3 === 0 ? '#c5a6e8' : '#a788ce'}
          />
          <rect
            x={636 + index * 27}
            y={322 + (index % 2) * 9}
            width={12}
            height={2}
            fill="#f2e4ff"
            opacity={0.7}
          />
        </g>
      ))}
      {/* Parede de tijolos encantados */}
      <rect x={637} y={240} width={180} height={82} fill="#241938" />
      <rect x={641} y={244} width={172} height={74} fill="#8c70bb" />
      {Array.from({ length: 6 }, (_, row) =>
        Array.from({ length: 6 }, (_, col) => (
          <rect
            key={`wall-brick-${row}-${col}`}
            x={642 + col * 28 + (row % 2) * 14}
            y={246 + row * 12}
            width={27}
            height={11}
            fill={(row + col) % 3 === 0 ? '#a88bd4' : row % 2 === 0 ? '#8f73bd' : '#7b61a8'}
            opacity={0.9}
          />
        )),
      )}
      <rect x={641} y={244} width={172} height={74} fill="none" stroke="#4a396b" strokeWidth={2} />
      {/* Telhado de cristais em degraus */}
      {[
        [684, 86, 196],
        [670, 114, 202],
        [654, 142, 208],
        [638, 170, 214],
        [622, 196, 220],
      ].map(([x, width, y], index) => (
        <g key={`hallow-roof-${index}`}>
          <rect x={x - 3} y={y - 3} width={width + 6} height={14} fill="#2b1d45" />
          <rect x={x} y={y} width={width} height={9} fill={index % 2 === 0 ? '#f3b8e0' : '#d89bd4'} />
          <rect x={x + 4} y={y} width={width - 8} height={2} fill="#fff0fb" />
          {Array.from({ length: Math.floor(width / 24) }, (_, tile) => (
            <rect
              key={`roof-tile-${index}-${tile}`}
              x={x + 8 + tile * 24}
              y={y + 3}
              width={2}
              height={6}
              fill="#9561ad"
              opacity={0.7}
            />
          ))}
        </g>
      ))}
      {/* Agulha de cristal no topo */}
      <CrystalSpire
        x={727}
        baseY={196}
        height={70}
        width={24}
        color="#8fdcf0"
        colorLight="#e5fcff"
        colorDark="#3e7fa6"
        glow="#bff4ff"
      />
      {/* Portal arqueado com luz interna */}
      <rect x={704} y={264} width={46} height={58} fill="#1d1430" />
      <rect x={708} y={268} width={38} height={54} fill="#f6c9e8" className="world-window-glow" />
      <rect x={712} y={272} width={30} height={50} fill="#a9ecfa" />
      <rect x={716} y={276} width={10} height={42} fill="#e8fdff" opacity={0.85} />
      <rect x={704} y={260} width={10} height={10} fill="#1d1430" />
      <rect x={740} y={260} width={10} height={10} fill="#1d1430" />
      <rect x={714} y={254} width={10} height={8} fill="#1d1430" />
      <rect x={730} y={254} width={10} height={8} fill="#1d1430" />
      <rect x={724} y={250} width={6} height={6} fill="#1d1430" />
      <rect x={704} y={318} width={46} height={6} fill="#e7d4fb" />
      <Glow x={727} y={300} size={110} color="#a9ecfa" opacity={0.25} />
      {/* Vitrais laterais */}
      {[652, 760].map((wx, index) => (
        <g key={`stained-${index}`}>
          <rect x={wx} y={258} width={30} height={38} fill="#231736" />
          <rect x={wx + 3} y={261} width={11} height={10} fill="#ffd2ea" />
          <rect x={wx + 16} y={261} width={11} height={10} fill="#ffe8a1" />
          <rect x={wx + 3} y={274} width={11} height={9} fill="#a4edf8" />
          <rect x={wx + 16} y={274} width={11} height={9} fill="#ffd2ea" />
          <rect x={wx + 3} y={286} width={11} height={7} fill="#c9a6f5" />
          <rect x={wx + 16} y={286} width={11} height={7} fill="#a4edf8" />
          <Glow x={wx + 15} y={278} size={72} color="#f6c9e8" opacity={0.2} />
        </g>
      ))}
      {/* Bandeiras e cristais de parede */}
      <rect x={790} y={240} width={4} height={12} fill="#2c1d44" />
      <rect x={784} y={252} width={18} height={38} fill="#3b2659" />
      <rect x={787} y={255} width={12} height={30} fill="#f4a7dd" />
      <rect x={791} y={261} width={4} height={4} fill="#fff3c4" />
      <rect x={791} y={271} width={4} height={4} fill="#fff3c4" />
      <rect x={788} y={287} width={4} height={5} fill="#f4a7dd" />
      <rect x={795} y={287} width={4} height={5} fill="#f4a7dd" />
      <rect x={640} y={238} width={4} height={12} fill="#2c1d44" />
      <rect x={634} y={250} width={18} height={34} fill="#3b2659" />
      <rect x={637} y={253} width={12} height={26} fill="#9fe3f2" />
      <rect x={641} y={259} width={4} height={4} fill="#ffffff" />
      <rect x={638} y={281} width={4} height={4} fill="#9fe3f2" />
      <rect x={645} y={281} width={4} height={4} fill="#9fe3f2" />
      {/* Degraus frontais */}
      <rect x={680} y={330} width={94} height={6} fill="#e7d4fb" />
      <rect x={672} y={336} width={110} height={6} fill="#bda4df" />
      <rect x={664} y={340} width={126} height={5} fill="#9077b7" />
    </g>
  );
}

export function HallowBiome() {
  return (
    <g>
      <g className="world-parallax world-parallax--far">
        <path
          d="M0 314 V254 H54 V236 H110 V220 H168 V238 H232 V260 H300 V244 H356 V226 H420 V208 H486 V230 H552 V252 H620 V234 H690 V216 H754 V238 H826 V224 H892 V242 H960 V314 Z"
          fill="#7d6da8"
        />
        <path
          d="M0 314 V278 H82 V264 H168 V278 H260 V262 H352 V280 H456 V266 H566 V282 H678 V264 H786 V280 H882 V266 H960 V314 Z"
          fill="#625387"
        />
        <g fill="#4e4175" opacity={0.85}>
          <rect x={70} y={270} width={26} height={44} />
          <rect x={78} y={250} width={10} height={22} />
          <rect x={374} y={270} width={22} height={44} />
          <rect x={382} y={248} width={8} height={24} />
          <rect x={822} y={270} width={24} height={44} />
          <rect x={830} y={250} width={9} height={22} />
        </g>
      </g>

      <g className="world-parallax world-parallax--mid">
        <OakTree
          x={92}
          baseY={330}
          height={242}
          seed={11}
          trunk="#b79fca"
          trunkLight="#e3d2ec"
          trunkDark="#7a6695"
          leaf="#f39ac5"
          leafLight="#ffd1e9"
          leafDark="#b96b9e"
        />
        <OakTree
          x={262}
          baseY={332}
          height={184}
          seed={12}
          trunk="#c1afd2"
          trunkLight="#efe3f5"
          trunkDark="#817199"
          leaf="#8ddbe8"
          leafLight="#c9f7ff"
          leafDark="#5a9eb5"
        />
        <OakTree
          x={894}
          baseY={340}
          height={294}
          seed={13}
          trunk="#b79fca"
          trunkLight="#e3d2ec"
          trunkDark="#7a6695"
          leaf="#c9a5f0"
          leafLight="#ead6ff"
          leafDark="#8a66b8"
        />
        <OakTree
          x={544}
          baseY={330}
          height={156}
          seed={14}
          trunk="#c1afd2"
          trunkLight="#efe3f5"
          trunkDark="#817199"
          leaf="#f39ac5"
          leafLight="#ffd1e9"
          leafDark="#b96b9e"
        />
      </g>
      <PrismShrine />

      <BlockGround
        topY={318}
        palette={{
          topLight: '#f7def3',
          topMid: '#ddbce9',
          topDark: '#9f82bf',
          dirt: '#4f4168',
          dirtLight: '#6d5a88',
          dirtDark: '#352b4c',
          speck: '#d9b8f2',
        }}
      />

      <SceneNpc npc="wizard" x={688} baseY={336} scale={1.74} />
      <SceneNpc npc="nurse" x={764} baseY={336} scale={1.7} />

      <g className="world-parallax world-parallax--near">
        <CrystalSpire
          x={152}
          baseY={348}
          height={92}
          width={28}
          color="#f3a6dc"
          colorLight="#ffe2f6"
          colorDark="#a45c9c"
          glow="#ffd6f5"
          seed={1}
        />
        <CrystalSpire
          x={184}
          baseY={354}
          height={48}
          width={18}
          color="#9be1f0"
          colorLight="#e7fcff"
          colorDark="#4a8aa6"
          glow="#c8f8ff"
          seed={2}
        />
        <CrystalSpire
          x={576}
          baseY={338}
          height={62}
          width={22}
          color="#cba9f5"
          colorLight="#f4e9ff"
          colorDark="#6e4fa2"
          glow="#ead6ff"
          seed={3}
        />
        <CrystalSpire
          x={914}
          baseY={350}
          height={98}
          width={26}
          color="#9be1f0"
          colorLight="#e7fcff"
          colorDark="#4a8aa6"
          glow="#c8f8ff"
          seed={4}
        />
        <PixelFlower x={340} y={362} petal="#f6a8da" center="#ffe8a1" size={1.3} />
        <PixelFlower x={376} y={384} petal="#9fe3f2" center="#fff3c4" size={1.1} />
        <PixelFlower x={620} y={372} petal="#ffe8a1" center="#f6a8da" size={1.2} />
        <PixelFlower x={856} y={366} petal="#f6a8da" center="#fff3c4" size={1.35} />
        <PixelFlower x={890} y={392} petal="#cba9f5" center="#ffe8a1" size={1.5} />
        <g fill="#8e7bb8">
          <rect x={46} y={372} width={38} height={16} />
          <rect x={54} y={364} width={20} height={10} />
          <rect x={52} y={366} width={16} height={3} fill="#d8c8ef" />
        </g>
        <g>
          {[
            [420, 238],
            [490, 288],
            [600, 228],
            [860, 260],
            [286, 250],
          ].map(([x, y], index) => (
            <g
              key={`butterfly-${index}`}
              className="world-butterfly"
              style={{ animationDelay: `${index * 700}ms` }}
            >
              <rect x={x} y={y} width={4} height={4} fill={index % 2 === 0 ? '#ffd2ea' : '#a4edf8'} />
              <rect x={x - 4} y={y - 2} width={4} height={4} fill={index % 2 === 0 ? '#f6a8da' : '#8fe3f2'} />
              <rect x={x + 4} y={y - 2} width={4} height={4} fill={index % 2 === 0 ? '#f6a8da' : '#8fe3f2'} />
              <rect x={x + 1} y={y + 2} width={2} height={4} fill="#5a457b" />
            </g>
          ))}
        </g>
      </g>

      <DriftMotes color="#ffe2f6" count={16} yMin={140} yMax={400} seed={5} />
      <g className="world-twinkle-layer">
        {[
          [230, 180, 4],
          [420, 140, 3],
          [516, 210, 4],
          [650, 118, 3],
          [844, 172, 4],
          [920, 122, 3],
          [122, 230, 3],
        ].map(([x, y, size], index) => (
          <rect
            key={`spark-${index}`}
            x={x}
            y={y}
            width={size}
            height={size}
            fill="#fff2b8"
            style={{ animationDelay: `${index * 450}ms` }}
          />
        ))}
      </g>
    </g>
  );
}
