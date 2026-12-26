import {
  BlockGround,
  CritterPenguin,
  CrystalSpire,
  FallingParticles,
  Glow,
  PineTree,
  SceneNpc,
} from '../sceneKit';

function BorealCabin() {
  return (
    <g>
      <rect x={608} y={342} width={232} height={12} fill="#13202c" opacity={0.45} />
      {/* Fundação de pedra e gelo */}
      <rect x={628} y={322} width={198} height={22} fill="#263541" />
      {Array.from({ length: 7 }, (_, index) => (
        <g key={`snow-foundation-${index}`}>
          <rect x={632 + index * 27} y={325 + (index % 2) * 8} width={24} height={8} fill={index % 2 ? '#5a7182' : '#6c8596'} />
          <rect x={634 + index * 27} y={326 + (index % 2) * 8} width={11} height={2} fill="#c6e2ef" opacity={0.6} />
        </g>
      ))}
      {/* Parede de madeira boreal */}
      <rect x={638} y={238} width={178} height={88} fill="#1e191b" />
      <rect x={642} y={242} width={170} height={80} fill="#5c4a45" />
      {Array.from({ length: 8 }, (_, index) => (
        <g key={`boreal-plank-${index}`}>
          <rect x={642} y={248 + index * 9} width={170} height={2} fill="#372c2c" />
          <rect x={646 + (index % 3) * 52} y={242 + index * 9} width={22} height={1} fill="#8a7266" opacity={0.5} />
        </g>
      ))}
      {[642, 792].map((px) => (
        <g key={`beam-${px}`}>
          <rect x={px} y={238} width={8} height={88} fill="#2b2223" />
          <rect x={px + 2} y={240} width={4} height={84} fill="#776058" />
        </g>
      ))}
      <rect x={642} y={280} width={170} height={6} fill="#3b2f30" />
      <rect x={642} y={278} width={170} height={2} fill="#8d7468" />
      {/* Telhado de neve em degraus */}
      {[
        [682, 92, 198],
        [666, 124, 208],
        [650, 158, 218],
        [632, 196, 228],
      ].map(([x, width, y], index) => (
        <g key={`snow-roof-${index}`}>
          <rect x={x - 3} y={y - 3} width={width + 6} height={16} fill="#243442" />
          <rect x={x} y={y} width={width} height={11} fill={index % 2 === 0 ? '#f2fbff' : '#d8edf7'} />
          <rect x={x + 4} y={y + 8} width={width - 8} height={4} fill="#9ec2d8" />
          <rect x={x + 8} y={y} width={width - 16} height={3} fill="#ffffff" />
          {Array.from({ length: Math.floor(width / 34) }, (_, bump) => (
            <rect key={`snow-bump-${index}-${bump}`} x={x + 12 + bump * 34} y={y - 3} width={18} height={4} fill="#ffffff" opacity={0.85} />
          ))}
        </g>
      ))}
      <rect x={624} y={236} width={214} height={8} fill="#1d2b38" />
      <rect x={628} y={236} width={206} height={3} fill="#eaf7ff" />
      {/* Pingentes de gelo */}
      {[640, 676, 720, 762, 810, 834].map((x, index) => (
        <g key={`icicle-${index}`}>
          <rect x={x} y={244} width={5} height={10 + (index % 3) * 5} fill="#bfe8f8" />
          <rect x={x + 1} y={244} width={2} height={7 + (index % 3) * 4} fill="#f2fdff" />
        </g>
      ))}
      {/* Chaminé com fumaça */}
      <rect x={772} y={166} width={28} height={64} fill="#1b2a36" />
      <rect x={776} y={170} width={20} height={58} fill="#526b7c" />
      <rect x={780} y={174} width={4} height={52} fill="#7b96a8" opacity={0.6} />
      <rect x={768} y={162} width={36} height={8} fill="#223644" />
      <rect x={770} y={160} width={32} height={4} fill="#eaf7ff" />
      <g fill="#dceaf2" className="world-smoke-group">
        <rect x={784} y={150} width={8} height={8} opacity={0.4} className="world-smoke" />
        <rect x={790} y={134} width={11} height={10} opacity={0.3} className="world-smoke world-smoke--b" />
        <rect x={782} y={118} width={14} height={11} opacity={0.22} className="world-smoke world-smoke--c" />
      </g>
      {/* Janelas aquecidas */}
      {[656, 760].map((wx, index) => (
        <g key={`cabin-window-${index}`}>
          <rect x={wx} y={254} width={34} height={30} fill="#201719" />
          <rect x={wx + 3} y={257} width={28} height={24} fill="#ffd06a" className="world-window-glow" />
          <rect x={wx + 3} y={257} width={10} height={10} fill="#fff1c2" opacity={0.9} />
          <rect x={wx + 16} y={257} width={2} height={24} fill="#43302b" />
          <rect x={wx + 3} y={268} width={28} height={2} fill="#43302b" />
          <rect x={wx - 3} y={284} width={40} height={4} fill="#755d54" />
          <rect x={wx - 4} y={285} width={42} height={2} fill="#eef9ff" />
          <Glow x={wx + 17} y={269} size={78} color="#ffd06a" opacity={0.23} />
        </g>
      ))}
      {/* Porta com janelinha e placa de engrenagem */}
      <rect x={708} y={274} width={40} height={52} fill="#1d1516" />
      <rect x={712} y={278} width={32} height={48} fill="#4a3631" />
      <rect x={712} y={278} width={32} height={3} fill="#7d6257" />
      <rect x={722} y={286} width={12} height={12} fill="#ffd06a" opacity={0.8} />
      <rect x={726} y={286} width={2} height={12} fill="#43302b" />
      <rect x={736} y={306} width={4} height={4} fill="#ffd06a" />
      <rect x={690} y={226} width={44} height={24} fill="#1b1213" />
      <rect x={693} y={229} width={38} height={18} fill="#6e5b4f" />
      <rect x={706} y={232} width={12} height={12} fill="#b8d3dd" />
      <rect x={710} y={236} width={4} height={4} fill="#455d6b" />
      <rect x={696} y={238} width={8} height={3} fill="#e9f6fb" />
      <rect x={720} y={236} width={8} height={3} fill="#e9f6fb" />
      {/* Lanterna da porta */}
      <rect x={690} y={258} width={2} height={10} fill="#1b1213" />
      <rect x={684} y={268} width={13} height={16} fill="#1b1213" />
      <rect x={686} y={270} width={9} height={11} fill="#ffd06a" />
      <rect x={688} y={272} width={5} height={7} fill="#fff4cf" />
      {/* Ferramentas e banco de neve */}
      <rect x={806} y={302} width={30} height={8} fill="#2c2422" />
      <rect x={809} y={304} width={24} height={4} fill="#8c6d52" />
      <rect x={812} y={310} width={4} height={30} fill="#4b3b32" />
      <rect x={828} y={310} width={4} height={30} fill="#4b3b32" />
      <rect x={616} y={316} width={22} height={26} fill="#4a3a32" />
      <rect x={618} y={318} width={18} height={4} fill="#ee9c43" />
      {/* Neve acumulada na base */}
      <path d="M602 340 Q638 330 674 340 Q712 346 750 338 Q800 330 846 340 V348 H602 Z" fill="#eef9ff" />
      <path d="M602 344 Q660 338 712 344 Q780 348 846 342 V350 H602 Z" fill="#b8d6e6" />
    </g>
  );
}

function FrozenLake() {
  return (
    <g>
      <path d="M44 386 Q128 366 246 372 Q318 376 362 388 Q306 408 196 412 Q98 410 44 386 Z" fill="#2d5168" />
      <path d="M62 386 Q140 372 240 378 Q300 382 336 388 Q280 402 196 406 Q110 404 62 386 Z" fill="#7cc5dd" />
      <path d="M86 386 Q156 378 236 382 Q276 384 300 388 Q250 398 190 400 Q130 399 86 386 Z" fill="#a6e2f1" opacity={0.72} />
      <g fill="#e6fbff" opacity={0.7}>
        <rect x={110} y={384} width={52} height={3} />
        <rect x={206} y={392} width={44} height={3} />
        <rect x={148} y={396} width={24} height={2} />
      </g>
      <g stroke="#4b8ca6" strokeWidth={2} opacity={0.65}>
        <path d="M150 382 L176 392 L158 402" fill="none" />
        <path d="M232 380 L250 390 L238 398" fill="none" />
      </g>
    </g>
  );
}

export function SnowBiome() {
  return (
    <g>
      <g className="world-parallax world-parallax--far">
        <rect x={0} y={90} width={960} height={232} fill="#7d9eb8" opacity={0.55} />
        <path
          d="M0 326 L0 244 L62 170 L104 222 L176 108 L250 238 L292 198 L344 260 L420 152 L494 250 L552 196 L612 262 L700 164 L762 242 L820 190 L888 262 L960 208 L960 326 Z"
          fill="#567a98"
        />
        <g fill="#eef9ff">
          <path d="M176 108 L138 172 L160 164 L174 184 L190 158 L212 176 Z" />
          <path d="M420 152 L378 220 L402 208 L418 230 L436 202 L460 220 Z" />
          <path d="M700 164 L660 224 L684 214 L698 234 L714 208 L738 226 Z" />
          <path d="M820 190 L786 240 L806 232 L820 250 L834 226 L854 240 Z" />
          <path d="M62 170 L36 214 L54 206 L66 224 L78 202 L96 214 Z" />
        </g>
        <path
          d="M0 326 L0 282 H72 V268 H156 V282 H244 V264 H340 V280 H436 V268 H544 V284 H654 V270 H760 V284 H864 V270 H960 V326 Z"
          fill="#3f6380"
        />
        <g fill="#d6ecf6" opacity={0.8}>
          <rect x={72} y={268} width={84} height={5} />
          <rect x={244} y={264} width={96} height={5} />
          <rect x={544} y={284} width={110} height={5} />
          <rect x={760} y={284} width={104} height={5} />
        </g>
      </g>

      <g className="world-parallax world-parallax--mid">
        <PineTree x={78} baseY={338} height={238} snow="#eef9ff" />
        <PineTree x={176} baseY={336} height={178} snow="#eef9ff" />
        <PineTree x={286} baseY={334} height={150} snow="#dff2fb" />
        <PineTree x={548} baseY={334} height={182} snow="#eef9ff" />
        <PineTree x={896} baseY={344} height={276} snow="#eef9ff" />
        <PineTree x={852} baseY={336} height={150} snow="#dff2fb" />
      </g>
      <BorealCabin />

      <BlockGround
        topY={322}
        palette={{
          topLight: '#f7fcff',
          topMid: '#dcecf5',
          topDark: '#9fbdd1',
          dirt: '#607f96',
          dirtLight: '#7b9db3',
          dirtDark: '#405a6e',
          speck: '#c9e4f1',
        }}
        blade={false}
      />
      <FrozenLake />

      <SceneNpc npc="mechanic" x={732} baseY={342} scale={1.84} />

      <g className="world-parallax world-parallax--near">
        <path d="M0 368 Q100 354 210 364 Q310 374 400 360 Q490 348 590 362 Q700 376 806 358 Q886 346 960 362 V420 H0 Z" fill="#e8f5fc" />
        <path d="M0 390 Q140 380 290 390 Q430 398 580 386 Q740 374 880 388 Q930 392 960 388 V420 H0 Z" fill="#c7e0ee" />
        <path d="M40 408 Q150 398 280 406 Q430 414 560 402 Q720 392 860 404 Q920 408 960 404 V420 H0 Z" fill="#f1faff" />
        <PathSnowPines />
        <CritterPenguin x={398} baseY={398} scale={1.55} />
        <CrystalSpire
          x={478}
          baseY={402}
          height={52}
          width={18}
          color="#a6e6f7"
          colorLight="#f0fdff"
          colorDark="#4e8ca8"
          glow="#c8f4ff"
          seed={2}
        />
        <CrystalSpire
          x={504}
          baseY={404}
          height={34}
          width={14}
          color="#c6d9f7"
          colorLight="#ffffff"
          colorDark="#6883b0"
          glow="#e0f3ff"
          seed={1}
        />
        <g fill="#f4fbff">
          <rect x={630} y={392} width={54} height={16} />
          <rect x={644} y={384} width={26} height={10} />
          <rect x={642} y={386} width={20} height={3} fill="#ffffff" />
          <rect x={858} y={388} width={64} height={20} />
          <rect x={876} y={378} width={30} height={12} />
        </g>
        <g fill="#9fbdd1">
          <rect x={630} y={404} width={54} height={4} />
          <rect x={858} y={404} width={64} height={4} />
        </g>
        <g fill="#5f8a6b">
          <rect x={118} y={376} width={4} height={18} />
          <rect x={110} y={380} width={10} height={4} />
          <rect x={122} y={382} width={10} height={4} />
          <rect x={764} y={386} width={4} height={20} />
          <rect x={756} y={392} width={10} height={4} />
          <rect x={768} y={394} width={10} height={4} />
        </g>
      </g>

      <FallingParticles color="#ffffff" count={28} className="world-snowfall" seed={9} />
    </g>
  );
}

function PathSnowPines() {
  return (
    <>
      <PineTree x={36} baseY={408} height={128} tiers={4} needle="#24463f" needleLight="#3c6b60" snow="#f7fcff" />
      <PineTree x={910} baseY={406} height={116} tiers={4} needle="#24463f" needleLight="#3c6b60" snow="#f7fcff" />
    </>
  );
}
