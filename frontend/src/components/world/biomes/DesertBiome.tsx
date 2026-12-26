import {
  BlockGround,
  DriftMotes,
  Glow,
  PalmTree,
  PixelFlower,
  SceneNpc,
} from '../sceneKit';

function Cactus({
  x,
  baseY,
  height = 84,
  flower,
}: {
  x: number;
  baseY: number;
  height?: number;
  flower?: string;
}) {
  const width = Math.max(16, height * 0.24);
  const armY = baseY - height * 0.52;
  return (
    <g>
      <rect x={x - width / 2 - 2} y={baseY - height - 2} width={width + 4} height={height + 4} fill="#183c25" />
      <rect x={x - width / 2} y={baseY - height} width={width} height={height} fill="#3f7d3c" />
      <rect x={x - width / 2 + 3} y={baseY - height + 2} width={4} height={height - 4} fill="#68a653" />
      <rect x={x + width / 2 - 4} y={baseY - height + 4} width={3} height={height - 6} fill="#2c5c2d" />
      <rect x={x - width / 2 - 18} y={armY} width={18} height={9} fill="#2c5c2d" />
      <rect x={x - width / 2 - 18} y={armY - 22} width={10} height={30} fill="#3f7d3c" />
      <rect x={x - width / 2 - 16} y={armY - 20} width={3} height={22} fill="#68a653" />
      <rect x={x + width / 2} y={armY + 10} width={18} height={9} fill="#2c5c2d" />
      <rect x={x + width / 2 + 8} y={armY - 12} width={10} height={31} fill="#3f7d3c" />
      <rect x={x + width / 2 + 10} y={armY - 10} width={3} height={24} fill="#68a653" />
      <g fill="#e9d7a0" opacity={0.8}>
        <rect x={x - width / 2 - 4} y={baseY - height * 0.32} width={3} height={3} />
        <rect x={x + width / 2 + 1} y={baseY - height * 0.68} width={3} height={3} />
        <rect x={x - width / 2 - 22} y={armY - 28} width={3} height={3} />
        <rect x={x + width / 2 + 4} y={armY + 4} width={3} height={3} />
        <rect x={x - width / 2 + 2} y={baseY - height * 0.8} width={2} height={3} />
      </g>
      {flower && (
        <g>
          <rect x={x - 4} y={baseY - height - 9} width={8} height={9} fill={flower} />
          <rect x={x - 2} y={baseY - height - 7} width={4} height={4} fill="#fff3c4" />
        </g>
      )}
    </g>
  );
}

function SandstoneRuin() {
  return (
    <g>
      <rect x={624} y={340} width={240} height={12} fill="#3a2511" opacity={0.4} />
      {/* Plataforma, parede e cobertura em degraus */}
      <rect x={632} y={322} width={214} height={20} fill="#3c2815" />
      <rect x={636} y={322} width={206} height={15} fill="#c19a59" />
      <rect x={636} y={322} width={206} height={3} fill="#e5c689" />
      <rect x={654} y={244} width={170} height={82} fill="#3c2815" />
      <rect x={658} y={248} width={162} height={78} fill="#b99151" />
      {Array.from({ length: 6 }, (_, row) =>
        Array.from({ length: 6 }, (_, col) => (
          <rect
            key={`temple-brick-${row}-${col}`}
            x={658 + col * 27 + (row % 2) * 12}
            y={250 + row * 13}
            width={24}
            height={10}
            fill={(row + col) % 3 === 0 ? '#cba665' : row % 2 === 0 ? '#b99151' : '#a57f43'}
          />
        )),
      )}
      {[
        [646, 186, 236],
        [664, 150, 226],
        [684, 110, 216],
        [706, 66, 206],
      ].map(([x, width, y], index) => (
        <g key={`temple-roof-${index}`}>
          <rect x={x - 3} y={y - 3} width={width + 6} height={14} fill="#3c2815" />
          <rect x={x} y={y} width={width} height={9} fill={index % 2 === 0 ? '#d3ae6d' : '#c29b59'} />
          <rect x={x + 3} y={y} width={width - 6} height={2} fill="#f0d79d" />
        </g>
      ))}
      {/* Entrada escura com brilho dourado */}
      <rect x={716} y={268} width={46} height={58} fill="#2a1b0d" />
      <rect x={721} y={273} width={36} height={53} fill="#3e2a16" />
      <rect x={726} y={280} width={26} height={46} fill="#e8b44a" opacity={0.52} className="world-window-glow" />
      <rect x={731} y={286} width={16} height={40} fill="#ffe08a" opacity={0.7} />
      <Glow x={739} y={310} size={112} color="#ffd45e" opacity={0.26} />
      <rect x={712} y={262} width={54} height={8} fill="#8d6a38" />
      <rect x={714} y={262} width={50} height={2} fill="#e3c685" />
      {/* Disco solar esculpido */}
      <rect x={730} y={252} width={18} height={12} fill="#6f522a" />
      <rect x={735} y={250} width={8} height={16} fill="#e8b44a" />
      <rect x={728} y={255} width={22} height={6} fill="#e8b44a" />
      <rect x={735} y={254} width={8} height={8} fill="#fff2b8" />
      {/* Colunas laterais e vasos */}
      {[660, 790].map((px) => (
        <g key={`ruin-column-${px}`}>
          <rect x={px - 2} y={282} width={20} height={50} fill="#3c2815" />
          <rect x={px} y={284} width={16} height={46} fill="#c6a061" />
          <rect x={px + 2} y={284} width={4} height={46} fill="#e6ca8f" />
          <rect x={px + 10} y={284} width={4} height={46} fill="#95733d" />
          <rect x={px - 4} y={278} width={24} height={7} fill="#a9844a" />
          <rect x={px - 4} y={330} width={24} height={7} fill="#8a6838" />
        </g>
      ))}
      {/* Lojas e estandarte */}
      <rect x={774} y={250} width={24} height={44} fill="#4a2d15" />
      <rect x={777} y={253} width={18} height={38} fill="#a8382f" />
      <rect x={783} y={259} width={6} height={6} fill="#ffd45e" />
      <rect x={783} y={271} width={6} height={12} fill="#f3c96b" opacity={0.7} />
      <rect x={779} y={291} width={4} height={4} fill="#a8382f" />
      <rect x={789} y={291} width={4} height={4} fill="#a8382f" />
      {/* Blocos de arenito soltos */}
      <rect x={624} y={316} width={22} height={14} fill="#a47e42" />
      <rect x={626} y={318} width={18} height={3} fill="#d6b474" />
      <rect x={826} y={302} width={24} height={26} fill="#b28b4d" />
      <rect x={828} y={304} width={20} height={3} fill="#e0c184" />
      <rect x={828} y={316} width={20} height={2} fill="#806030" />
    </g>
  );
}

function MerchantStall() {
  return (
    <g>
      <rect x={548} y={338} width={100} height={10} fill="#3c2612" opacity={0.45} />
      <rect x={556} y={258} width={6} height={82} fill="#2e1d0f" />
      <rect x={630} y={258} width={6} height={82} fill="#2e1d0f" />
      <rect x={560} y={262} width={4} height={76} fill="#8f6b36" />
      <rect x={634} y={262} width={4} height={76} fill="#8f6b36" />
      {/* Toldo listrado */}
      {[
        [552, 70, 256],
        [560, 58, 264],
        [572, 44, 272],
      ].map(([x, width, y], index) => (
        <g key={`stall-roof-${index}`}>
          <rect x={x} y={y} width={width} height={1} fill="transparent" />
          <rect x={x} y={y} width={width} height={9} fill={index % 2 === 0 ? '#b3453f' : '#e6c267'} />
        </g>
      ))}
      <g>
        <rect x={546} y={254} width={104} height={10} fill="#5a1f1c" />
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={`stripe-${i}`} x={549 + i * 12} y={255} width={7} height={8} fill={i % 2 === 0 ? '#d05a4d' : '#f0d17e'} />
        ))}
        <rect x={546} y={264} width={104} height={4} fill="#7f3027" />
      </g>
      {/* Balcão e tapete */}
      <rect x={562} y={306} width={70} height={8} fill="#2e1c0e" />
      <rect x={566} y={308} width={62} height={5} fill="#a06c3b" />
      <rect x={570} y={314} width={6} height={22} fill="#3a2412" />
      <rect x={618} y={314} width={6} height={22} fill="#3a2412" />
      <rect x={548} y={336} width={96} height={8} fill="#9b3b36" />
      <rect x={552} y={338} width={88} height={4} fill="#d3ad57" opacity={0.75} />
      {/* Mercadorias e saco */}
      <rect x={570} y={296} width={12} height={10} fill="#3f8ea3" />
      <rect x={573} y={292} width={6} height={5} fill="#e8d6a2" />
      <rect x={588} y={294} width={10} height={12} fill="#d05a4d" />
      <rect x={590} y={290} width={6} height={5} fill="#f4e2b5" />
      <rect x={604} y={294} width={12} height={12} fill="#c69a3f" />
      <rect x={608} y={290} width={4} height={5} fill="#ffe08a" />
      <rect x={642} y={320} width={24} height={20} fill="#3b2714" />
      <rect x={645} y={322} width={18} height={16} fill="#b08a55" />
      <rect x={649} y={316} width={10} height={7} fill="#7a5a31" />
      <rect x={645} y={328} width={18} height={2} fill="#6f522c" />
    </g>
  );
}

export function DesertBiome() {
  return (
    <g>
      <g className="world-parallax world-parallax--far">
        {/* Pirâmides distantes */}
        <g>
          <rect x={62} y={214} width={168} height={96} fill="#b58a4e" />
          <rect x={84} y={194} width={124} height={22} fill="#c49a59" />
          <rect x={108} y={176} width={76} height={20} fill="#d0a765" />
          <rect x={128} y={160} width={36} height={18} fill="#dab370" />
          <rect x={62} y={296} width={168} height={14} fill="#9d7742" />
          <rect x={156} y={276} width={22} height={34} fill="#5a3f20" />
          <rect x={162} y={282} width={10} height={28} fill="#ffd162" opacity={0.45} />
        </g>
        <g opacity={0.75}>
          <rect x={780} y={238} width={116} height={72} fill="#c09555" />
          <rect x={798} y={220} width={80} height={20} fill="#cda363" />
          <rect x={814} y={204} width={46} height={18} fill="#d8b170" />
        </g>
        <path d="M0 326 V272 Q120 246 240 268 Q360 286 480 262 Q620 236 740 264 Q850 286 960 260 V326 Z" fill="#d0a15e" />
        <path d="M0 326 V290 Q150 268 300 288 Q470 304 640 282 Q800 262 960 284 V326 Z" fill="#bd8e4d" />
        {/* Aves distantes */}
        <g fill="#5d4021" className="world-bird">
          <rect x={310} y={138} width={18} height={4} />
          <rect x={302} y={132} width={10} height={6} />
          <rect x={326} y={132} width={10} height={6} />
          <rect x={398} y={168} width={14} height={3} />
          <rect x={392} y={163} width={8} height={5} />
          <rect x={412} y={163} width={8} height={5} />
        </g>
      </g>

      <g className="world-parallax world-parallax--mid">
        <PalmTree x={78} baseY={336} height={216} lean={1} />
        <PalmTree x={932} baseY={340} height={236} lean={-1} />
        <PalmTree x={482} baseY={332} height={152} lean={-1} coconuts={false} />
      </g>
      <SandstoneRuin />
      <MerchantStall />

      <BlockGround
        topY={326}
        palette={{
          topLight: '#f5dc99',
          topMid: '#e5c37a',
          topDark: '#bd9350',
          dirt: '#a5793f',
          dirtLight: '#c09051',
          dirtDark: '#7b562d',
          speck: '#f0d79d',
        }}
        blade={false}
      />

      <SceneNpc npc="travelingMerchant" x={702} baseY={338} scale={1.82} />

      <g className="world-parallax world-parallax--near">
        <path d="M0 380 Q120 366 260 374 Q440 386 610 370 Q790 356 960 374 V420 H0 Z" fill="#e7c77e" />
        <path d="M0 396 Q180 386 340 394 Q520 404 700 390 Q850 380 960 392 V420 H0 Z" fill="#d8b46a" />
        <Cactus x={148} baseY={376} height={96} flower="#f08a9f" />
        <Cactus x={332} baseY={392} height={68} />
        <Cactus x={868} baseY={388} height={102} flower="#f4c84f" />
        <g>
          <rect x={58} y={376} width={40} height={18} fill="#9a723b" />
          <rect x={68} y={366} width={22} height={12} fill="#b58a4d" />
          <rect x={74} y={368} width={10} height={3} fill="#e3c184" />
          <rect x={552} y={388} width={30} height={14} fill="#a57b41" />
          <rect x={560} y={380} width={14} height={9} fill="#c29757" />
          <rect x={730} y={392} width={44} height={16} fill="#9f763e" />
          <rect x={740} y={384} width={22} height={9} fill="#bd9252" />
        </g>
        <PixelFlower x={246} y={378} petal="#e8a04d" center="#fff3c4" stem="#7d8a3d" size={1.15} />
        <PixelFlower x={606} y={386} petal="#f08a9f" center="#ffe08a" stem="#7d8a3d" size={1.15} />
        <g fill="#8b7c3a">
          <rect x={404} y={382} width={4} height={18} />
          <rect x={396} y={386} width={10} height={4} />
          <rect x={408} y={388} width={10} height={4} />
          <rect x={766} y={374} width={4} height={20} />
          <rect x={758} y={380} width={10} height={4} />
          <rect x={770} y={382} width={10} height={4} />
        </g>
        <g fill="#f6e3b3" opacity={0.55}>
          <rect x={42} y={354} width={74} height={3} />
          <rect x={392} y={362} width={58} height={3} />
          <rect x={580} y={358} width={90} height={3} />
          <rect x={826} y={364} width={64} height={3} />
        </g>
        {/* Afloramentos de areia endurecida entre as dunas */}
        <g>
          <rect x={418} y={386} width={54} height={14} fill="#8f6a35" />
          <rect x={424} y={382} width={38} height={6} fill="#b58a4b" />
          <rect x={432} y={390} width={10} height={4} fill="#6f5129" />
          <rect x={452} y={388} width={12} height={4} fill="#6f5129" />
          <rect x={650} y={390} width={44} height={12} fill="#8f6a35" />
          <rect x={656} y={386} width={30} height={5} fill="#b58a4b" />
        </g>
      </g>

      <DriftMotes color="#ffe3a3" count={13} yMin={180} yMax={396} seed={7} />
    </g>
  );
}
