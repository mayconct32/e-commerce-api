import {
  CritterCrab,
  DriftMotes,
  Glow,
  PalmTree,
  SceneNpc,
} from '../sceneKit';

function OceanWater() {
  return (
    <g>
      <rect x={0} y={250} width={960} height={170} fill="#1b5a84" />
      <rect x={0} y={250} width={960} height={14} fill="#4c9dc2" />
      <rect x={0} y={250} width={960} height={4} fill="#9fdef0" opacity={0.75} />
      <rect x={0} y={264} width={960} height={22} fill="#246e9c" />
      <rect x={0} y={286} width={960} height={30} fill="#1d628e" />
      <rect x={0} y={316} width={960} height={34} fill="#19557e" />
      <rect x={0} y={350} width={960} height={70} fill="#164a70" />
      <g className="world-wave-layer">
        <g className="world-wave-band">
          <rect x={40} y={272} width={120} height={5} fill="#71c4df" opacity={0.75} />
          <rect x={212} y={270} width={68} height={4} fill="#a8e7f4" opacity={0.7} />
          <rect x={360} y={276} width={150} height={5} fill="#5ab2d2" opacity={0.7} />
          <rect x={556} y={272} width={92} height={4} fill="#9fe1f2" opacity={0.7} />
          <rect x={712} y={276} width={136} height={5} fill="#6cc0dc" opacity={0.65} />
          <rect x={886} y={272} width={54} height={4} fill="#b3ecf7" opacity={0.65} />
        </g>
        <g className="world-wave-band world-wave-band--slow">
          <rect x={18} y={302} width={148} height={6} fill="#67b9d8" opacity={0.6} />
          <rect x={206} y={306} width={112} height={5} fill="#9ce0ef" opacity={0.55} />
          <rect x={362} y={300} width={184} height={6} fill="#4da6c9" opacity={0.65} />
          <rect x={584} y={306} width={134} height={5} fill="#89d4e7" opacity={0.55} />
          <rect x={752} y={302} width={160} height={6} fill="#58b1d1" opacity={0.6} />
        </g>
        <g className="world-wave-band">
          <rect x={50} y={334} width={190} height={6} fill="#3e95ba" opacity={0.65} />
          <rect x={282} y={338} width={116} height={5} fill="#7bcbe2" opacity={0.55} />
          <rect x={442} y={332} width={174} height={6} fill="#3b8fb4" opacity={0.6} />
          <rect x={652} y={338} width={150} height={5} fill="#6bc0da" opacity={0.5} />
          <rect x={840} y={334} width={96} height={6} fill="#3f95ba" opacity={0.55} />
        </g>
        <g className="world-wave-band world-wave-band--slow">
          <rect x={0} y={370} width={210} height={7} fill="#2f7fa4" opacity={0.55} />
          <rect x={244} y={376} width={160} height={6} fill="#63b7d2" opacity={0.45} />
          <rect x={444} y={370} width={200} height={7} fill="#2b769b" opacity={0.55} />
          <rect x={690} y={376} width={152} height={6} fill="#56aac8" opacity={0.45} />
          <rect x={880} y={372} width={70} height={6} fill="#2e7ca1" opacity={0.5} />
        </g>
      </g>
      <g className="world-water-shimmer" fill="#cef6ff" opacity={0.4}>
        <rect x={286} y={284} width={26} height={3} />
        <rect x={332} y={294} width={16} height={2} />
        <rect x={686} y={288} width={30} height={3} />
        <rect x={742} y={282} width={14} height={2} />
        <rect x={604} y={318} width={24} height={3} />
      </g>
    </g>
  );
}

function BeachShack() {
  return (
    <g>
      {/* Moradores do píer */} 
      <rect x={92} y={338} width={184} height={12} fill="#3a2512" opacity={0.4} />
      <rect x={112} y={318} width={138} height={24} fill="#3f2a17" />
      {Array.from({ length: 5 }, (_, index) => (
        <rect key={`shack-base-${index}`} x={116 + index * 27} y={322 + (index % 2) * 8} width={24} height={8} fill={index % 2 ? '#6d4d2a' : '#87613a'} />
      ))}
      <rect x={122} y={252} width={118} height={68} fill="#2b1b0f" />
      <rect x={126} y={256} width={110} height={60} fill="#9c6f40" />
      {Array.from({ length: 6 }, (_, index) => (
        <g key={`shack-plank-${index}`}>
          <rect x={126} y={262 + index * 9} width={110} height={2} fill="#6a4828" />
          <rect x={130 + (index % 2) * 42} y={256 + index * 9} width={18} height={1} fill="#c08c57" opacity={0.55} />
        </g>
      ))}
      {/* Telhado de palha em degraus */}
      {[
        [148, 66, 218],
        [134, 94, 228],
        [120, 122, 238],
        [106, 150, 246],
      ].map(([x, width, y], index) => (
        <g key={`thatched-${index}`}>
          <rect x={x - 3} y={y - 3} width={width + 6} height={13} fill="#3a2b16" />
          <rect x={x} y={y} width={width} height={8} fill={index % 2 === 0 ? '#c39b50' : '#ad8440'} />
          <rect x={x + 4} y={y} width={width - 8} height={2} fill="#e3c076" />
          {Array.from({ length: Math.floor(width / 22) }, (_, straw) => (
            <rect key={`straw-${index}-${straw}`} x={x + 10 + straw * 22} y={y + 4} width={2} height={4} fill="#7c5b2c" />
          ))}
        </g>
      ))}
      {/* Janela e porta */}
      <rect x={140} y={266} width={28} height={24} fill="#2a1a0e" />
      <rect x={143} y={269} width={22} height={18} fill="#ffd06a" className="world-window-glow" />
      <rect x={143} y={269} width={8} height={8} fill="#fff2c0" />
      <rect x={154} y={269} width={2} height={18} fill="#4a301b" />
      <rect x={202} y={280} width={28} height={42} fill="#2a1a0e" />
      <rect x={205} y={283} width={22} height={39} fill="#6f4a2a" />
      <rect x={205} y={283} width={22} height={3} fill="#a06f40" />
      <rect x={221} y={302} width={3} height={4} fill="#ffd06a" />
      {/* Rede de pesca e boias */}
      <g>
        <rect x={106} y={270} width={20} height={38} fill="#5f8f95" opacity={0.3} />
        {Array.from({ length: 5 }, (_, i) => (
          <g key={`net-${i}`}>
            <rect x={106} y={274 + i * 7} width={20} height={2} fill="#d5e9df" opacity={0.55} />
            <rect x={110 + i * 4} y={270} width={2} height={38} fill="#d5e9df" opacity={0.45} />
          </g>
        ))}
        <rect x={100} y={310} width={10} height={10} fill="#d9644a" />
        <rect x={102} y={312} width={4} height={4} fill="#ffb09a" />
        <rect x={114} y={312} width={8} height={8} fill="#e8c23c" />
      </g>
      <rect x={98} y={254} width={2} height={12} fill="#2b1b0f" />
      <rect x={92} y={266} width={14} height={17} fill="#2a1a0e" />
      <rect x={94} y={268} width={10} height={11} fill="#ffd06a" />
      <Glow x={99} y={272} size={74} color="#ffd06a" opacity={0.26} />
    </g>
  );
}

function WoodenPier() {
  return (
    <g>
      {[300, 366, 432, 498, 562].map((px, index) => (
        <g key={`pier-post-${px}`}>
          <rect x={px} y={348} width={10} height={52 + (index % 2) * 8} fill="#2a1b0e" />
          <rect x={px + 2} y={350} width={5} height={46 + (index % 2) * 7} fill="#77512d" />
          <rect x={px + 2} y={350} width={2} height={46 + (index % 2) * 7} fill="#a27444" opacity={0.65} />
        </g>
      ))}
      <rect x={286} y={340} width={292} height={8} fill="#2a1b0e" />
      <rect x={290} y={340} width={284} height={5} fill="#9c6d3d" />
      <rect x={290} y={340} width={284} height={2} fill="#cc9960" />
      {Array.from({ length: 12 }, (_, index) => (
        <rect key={`pier-plank-${index}`} x={302 + index * 23} y={345} width={2} height={4} fill="#5c3d22" />
      ))}
      <g>
        <rect x={552} y={328} width={8} height={16} fill="#2a1b0e" />
        <rect x={552} y={326} width={8} height={4} fill="#a27545" />
        <rect x={538} y={344} width={34} height={10} fill="#6f4829" />
        <rect x={542} y={330} width={8} height={16} fill="#8d5e37" />
        <rect x={550} y={326} width={8} height={4} fill="#c79861" />
      </g>
      <rect x={466} y={348} width={60} height={6} fill="#5d3d22" />
      <rect x={468} y={350} width={56} height={2} fill="#b2814b" />
    </g>
  );
}

export function OceanBiome() {
  return (
    <g>
      {/* Ilha distante, barco e gaivotas */}
      <g className="world-parallax world-parallax--far">
        <g fill="#275b55">
          <rect x={62} y={236} width={128} height={16} />
          <rect x={88} y={220} width={16} height={18} />
          <rect x={84} y={210} width={24} height={12} />
          <rect x={120} y={226} width={18} height={12} />
          <rect x={116} y={214} width={26} height={14} />
          <rect x={150} y={230} width={12} height={10} />
        </g>
        <g>
          <rect x={356} y={224} width={70} height={6} fill="#4e3a2d" />
          <rect x={374} y={188} width={4} height={36} fill="#4e3a2d" />
          <rect x={378} y={190} width={30} height={28} fill="#f4efe1" />
          <rect x={378} y={200} width={16} height={18} fill="#e8d39c" />
          <rect x={402} y={190} width={8} height={28} fill="#d49a4e" opacity={0.45} />
          <rect x={364} y={230} width={54} height={8} fill="#2b7b9e" />
        </g>
        <g fill="#f6fbff" className="world-gull">
          <rect x={184} y={128} width={18} height={4} />
          <rect x={176} y={122} width={10} height={6} />
          <rect x={200} y={122} width={10} height={6} />
          <rect x={640} y={96} width={14} height={3} />
          <rect x={634} y={91} width={8} height={5} />
          <rect x={652} y={91} width={8} height={5} />
          <rect x={764} y={152} width={16} height={3} />
          <rect x={756} y={147} width={9} height={5} />
          <rect x={778} y={147} width={9} height={5} />
        </g>
      </g>

      <OceanWater />

      <g className="world-parallax world-parallax--mid">
        <PalmTree x={52} baseY={346} height={204} lean={1} />
        <PalmTree x={246} baseY={340} height={222} lean={1} />
      </g>

      {/* Praia */}
      <g>
        <path d="M0 318 H366 L326 340 L284 364 L238 388 L180 420 H0 Z" fill="#d5b06a" />
        <path d="M0 318 H366 L350 328 H0 Z" fill="#f1d796" />
        <path d="M0 336 H326 L294 354 L230 372 L180 398 L124 420 H0 Z" fill="#c39a57" opacity={0.55} />
        <path d="M350 330 L326 340 L284 364 L238 388 L180 420 H172 L228 384 L274 360 L316 336 Z" fill="#c7edf7" opacity={0.6} className="world-foam" />
        <g fill="#f3dc9f" opacity={0.65}>
          <rect x={40} y={352} width={72} height={3} />
          <rect x={132} y={362} width={56} height={3} />
          <rect x={64} y={382} width={88} height={3} />
          <rect x={150} y={398} width={42} height={3} />
        </g>
      </g>
      <BeachShack />
      <WoodenPier />

      <SceneNpc npc="angler" x={498} baseY={342} scale={1.82} />

      <g className="world-parallax world-parallax--near">
        <g>
          <rect x={48} y={388} width={44} height={18} fill="#5a4e44" />
          <rect x={58} y={378} width={24} height={12} fill="#7c6e60" />
          <rect x={64} y={380} width={10} height={3} fill="#b4a593" />
          <rect x={344} y={394} width={34} height={14} fill="#4f463e" />
        </g>
        <g>
          <rect x={98} y={402} width={16} height={8} fill="#f2c0c9" />
          <rect x={96} y={396} width={4} height={10} fill="#f2c0c9" />
          <rect x={102} y={394} width={4} height={14} fill="#f7d6dc" />
          <rect x={108} y={396} width={4} height={10} fill="#f2c0c9" />
          <rect x={114} y={398} width={4} height={8} fill="#e4a5b2" />
        </g>
        <g fill="#e8785c">
          <rect x={236} y={404} width={8} height={16} />
          <rect x={228} y={396} width={8} height={16} />
          <rect x={244} y={396} width={8} height={16} />
          <rect x={220} y={406} width={8} height={12} />
          <rect x={252} y={406} width={8} height={12} />
          <rect x={238} y={402} width={4} height={10} fill="#ffd2a8" />
        </g>
        <CritterCrab x={162} baseY={408} scale={1.45} />
        <g fill="#6e9a5a">
          <rect x={408} y={382} width={4} height={18} />
          <rect x={400} y={386} width={10} height={4} />
          <rect x={410} y={388} width={10} height={4} />
          <rect x={824} y={390} width={4} height={18} />
        </g>
        <g fill="#86b3a9" opacity={0.7}>
          <rect x={330} y={378} width={14} height={3} />
          <rect x={546} y={386} width={20} height={3} />
          <rect x={688} y={394} width={28} height={3} />
          <rect x={808} y={380} width={18} height={3} />
        </g>
      </g>

      <DriftMotes color="#d7f7ff" count={11} yMin={160} yMax={392} seed={8} />
    </g>
  );
}
