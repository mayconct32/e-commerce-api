import {
  BlockGround,
  DriftMotes,
  FallingParticles,
  Glow,
  OakTree,
  PixelFlower,
  PixelMushroom,
  SceneNpc,
} from '../sceneKit';

function JungleGiantTree({
  x,
  baseY,
  height,
  seed = 0,
}: {
  x: number;
  baseY: number;
  height: number;
  seed?: number;
}) {
  const trunkW = Math.max(30, Math.round(height * 0.11));
  const topY = baseY - height;
  const half = Math.round(height * 0.36);
  return (
    <g>
      <rect x={x - trunkW / 2 - 4} y={topY + height * 0.3} width={trunkW + 8} height={height * 0.7 + 4} fill="#1f1710" />
      <rect x={x - trunkW / 2} y={topY + height * 0.31} width={trunkW} height={height * 0.69} fill="#5e3322" />
      <rect x={x - trunkW / 2 + 4} y={topY + height * 0.32} width={8} height={height * 0.64} fill="#935737" />
      <rect x={x + trunkW / 2 - 9} y={topY + height * 0.34} width={5} height={height * 0.62} fill="#3b2016" />
      {Array.from({ length: 5 }, (_, index) => (
        <rect
          key={`bark-${index}`}
          x={x - trunkW / 2 + 12 + (index % 2) * 6}
          y={topY + height * 0.42 + index * height * 0.1}
          width={4}
          height={height * 0.04}
          fill="#7a452d"
        />
      ))}
      <rect x={x - trunkW / 2 - 22} y={baseY - 10} width={24} height={10} fill="#3b2016" />
      <rect x={x + trunkW / 2 - 2} y={baseY - 10} width={26} height={10} fill="#3b2016" />
      <g fill="#184a2c">
        <rect x={x - half} y={topY + height * 0.12} width={half * 2} height={height * 0.18} />
        <rect x={x - half * 0.74} y={topY + height * 0.04} width={half * 1.48} height={height * 0.15} />
        <rect x={x - half * 0.36} y={topY - 6} width={half * 0.72} height={height * 0.09} />
      </g>
      <g fill="#27653a">
        <rect x={x - half * 0.84} y={topY + height * 0.14} width={half * 1.7} height={height * 0.12} />
        <rect x={x - half * 0.6} y={topY + height * 0.06} width={half * 1.2} height={height * 0.1} />
        <rect x={x - half * 0.28} y={topY + height * 0.02} width={half * 0.56} height={height * 0.06} />
      </g>
      <g fill="#4e9a4e">
        <rect x={x - half * 0.68} y={topY + height * 0.1} width={half * 0.44} height={height * 0.035} />
        <rect x={x + half * 0.14} y={topY + height * 0.17} width={half * 0.46} height={height * 0.03} />
        <rect x={x - half * 0.34} y={topY + height * 0.04} width={half * 0.28} height={height * 0.025} />
      </g>
      <g fill="#8bc75b">
        <rect x={x - half * 0.5} y={topY + height * 0.075} width={half * 0.2} height={height * 0.014} />
        <rect x={x + half * 0.28} y={topY + height * 0.2} width={half * 0.2} height={height * 0.014} />
      </g>
      <g fill="#3f7d38" className="world-vine">
        <rect x={x - half * 0.52} y={topY + height * 0.25} width={4} height={height * 0.25} />
        <rect x={x + half * 0.38} y={topY + height * 0.28} width={4} height={height * 0.2} />
        {seed % 2 === 0 && (
          <rect x={x + half * 0.1} y={topY + height * 0.22} width={4} height={height * 0.28} />
        )}
      </g>
    </g>
  );
}

function JunglePavilion() {
  return (
    <g>
      <rect x={610} y={342} width={224} height={12} fill="#0b130c" opacity={0.5} />
      {/* Base de tijolo de selva */}
      <rect x={626} y={318} width={194} height={28} fill="#1c2118" />
      {Array.from({ length: 7 }, (_, index) => (
        <g key={`jungle-brick-${index}`}>
          <rect
            x={630 + index * 27}
            y={322 + (index % 2) * 8}
            width={24}
            height={8}
            fill={index % 3 === 0 ? '#6f7a56' : '#566242'}
          />
          <rect
            x={632 + index * 27}
            y={323 + (index % 2) * 8}
            width={11}
            height={2}
            fill="#93a06f"
            opacity={0.55}
          />
        </g>
      ))}
      {/* Colunas de madeira rica */}
      {[636, 696, 760, 806].map((px) => (
        <g key={`column-${px}`}>
          <rect x={px - 2} y={238} width={16} height={84} fill="#1f110d" />
          <rect x={px} y={240} width={12} height={80} fill="#7c3c2c" />
          <rect x={px + 2} y={240} width={4} height={80} fill="#ad5e42" />
          <rect x={px + 8} y={240} width={3} height={80} fill="#52251c" />
          <rect x={px - 4} y={314} width={20} height={6} fill="#4a2118" />
        </g>
      ))}
      {/* Parede interna e janelas abertas */}
      <rect x={646} y={252} width={156} height={68} fill="#3b1f16" />
      <rect x={650} y={256} width={148} height={60} fill="#2a1a13" />
      <rect x={660} y={266} width={48} height={38} fill="#14110e" />
      <rect x={664} y={270} width={40} height={30} fill="#7da9a0" opacity={0.7} />
      <rect x={664} y={270} width={14} height={12} fill="#cae6dd" opacity={0.55} />
      <rect x={680} y={270} width={2} height={30} fill="#3b1f16" />
      <rect x={664} y={285} width={40} height={2} fill="#3b1f16" />
      {/* Mesa com frutas e lanterna */}
      <rect x={730} y={300} width={58} height={8} fill="#2a1510" />
      <rect x={733} y={302} width={52} height={5} fill="#a25237" />
      <rect x={736} y={310} width={6} height={16} fill="#4a2118" />
      <rect x={776} y={310} width={6} height={16} fill="#4a2118" />
      <rect x={744} y={292} width={8} height={8} fill="#e8b23a" />
      <rect x={747} y={288} width={3} height={5} fill="#7aa83e" />
      <rect x={760} y={294} width={10} height={6} fill="#c8553d" />
      <rect x={774} y={292} width={6} height={8} fill="#8fd0e6" />
      {/* Telhado de folhas em camadas */}
      {[
        [676, 104, 206],
        [654, 144, 214],
        [632, 184, 222],
        [612, 224, 230],
      ].map(([x, width, y], index) => (
        <g key={`leaf-roof-${index}`}>
          <rect x={x - 4} y={y - 4} width={width + 8} height={16} fill="#142a16" />
          <rect x={x} y={y} width={width} height={10} fill={index % 2 === 0 ? '#3f8a3e' : '#317236'} />
          <rect x={x + 6} y={y} width={width - 12} height={3} fill={index % 2 === 0 ? '#72b958' : '#5aa34c'} />
          {Array.from({ length: Math.floor(width / 26) }, (_, leaf) => (
            <g key={`leaf-${index}-${leaf}`}>
              <rect x={x + 12 + leaf * 26} y={y + 3} width={3} height={7} fill="#21502a" />
              <rect x={x + 20 + leaf * 26} y={y + 7} width={8} height={3} fill="#4d9445" opacity={0.8} />
            </g>
          ))}
        </g>
      ))}
      <rect x={618} y={228} width={210} height={6} fill="#20110d" />
      <rect x={622} y={229} width={202} height={2} fill="#9a5138" />
      {/* Trepadeiras e flores penduradas */}
      <g fill="#3f8a3e" className="world-vine">
        <rect x={606} y={234} width={4} height={52} />
        <rect x={618} y={238} width={4} height={34} />
        <rect x={826} y={234} width={4} height={46} />
        <rect x={818} y={240} width={3} height={28} />
      </g>
      <rect x={604} y={278} width={8} height={8} fill="#f08a9f" />
      <rect x={824} y={272} width={8} height={8} fill="#f4c84f" />
      {/* Lanterna da entrada */}
      <rect x={610} y={258} width={2} height={12} fill="#1b100c" />
      <rect x={604} y={270} width={14} height={18} fill="#1b100c" />
      <rect x={606} y={272} width={10} height={12} fill="#ffd45e" />
      <rect x={608} y={274} width={6} height={8} fill="#fff3c4" />
      <Glow x={611} y={278} size={82} color="#ffd45e" opacity={0.27} />
      {/* Baú sob a mesa */}
      <rect x={792} y={312} width={28} height={22} fill="#23130d" />
      <rect x={795} y={314} width={22} height={18} fill="#7a452d" />
      <rect x={798} y={314} width={3} height={18} fill="#e0aa35" />
      <rect x={812} y={314} width={3} height={18} fill="#e0aa35" />
      <rect x={804} y={320} width={5} height={5} fill="#ffe08a" />
    </g>
  );
}

function JungleBloom() {
  return (
    <g className="world-bloom">
      <Glow x={566} y={336} size={140} color="#f6d55c" opacity={0.2} />
      <rect x={560} y={346} width={12} height={62} fill="#2a5c2b" />
      <rect x={564} y={346} width={4} height={60} fill="#4e8e42" />
      <rect x={538} y={380} width={26} height={10} fill="#397734" />
      <rect x={570} y={384} width={32} height={11} fill="#397734" />
      <rect x={532} y={376} width={16} height={8} fill="#58a04b" />
      <rect x={586} y={380} width={18} height={8} fill="#58a04b" />
      <g fill="#6c2548">
        <rect x={544} y={322} width={44} height={32} />
        <rect x={552} y={306} width={28} height={54} />
        <rect x={534} y={338} width={64} height={16} />
      </g>
      <g fill="#c84273">
        <rect x={548} y={324} width={36} height={26} />
        <rect x={556} y={310} width={20} height={46} />
        <rect x={538} y={340} width={56} height={10} />
      </g>
      <g fill="#f28bb0">
        <rect x={554} y={328} width={20} height={8} />
        <rect x={560} y={318} width={10} height={16} />
        <rect x={542} y={342} width={10} height={5} />
      </g>
      <rect x={562} y={322} width={10} height={12} fill="#ffe08a" />
      <rect x={565} y={325} width={4} height={6} fill="#fff7d6" />
      <rect x={560} y={302} width={12} height={8} fill="#4e8e42" />
      <rect x={556} y={297} width={20} height={6} fill="#7cc45a" />
    </g>
  );
}

export function JungleBiome() {
  return (
    <g>
      {/* Copa distante fechando o topo */}
      <g className="world-parallax world-parallax--far">
        <rect x={0} y={0} width={960} height={64} fill="#173c22" />
        <g fill="#1e4d29">
          <rect x={0} y={54} width={180} height={26} />
          <rect x={120} y={42} width={220} height={32} />
          <rect x={300} y={56} width={200} height={24} />
          <rect x={470} y={38} width={240} height={34} />
          <rect x={690} y={54} width={270} height={28} />
        </g>
        <g fill="#2c6d38">
          <rect x={40} y={62} width={90} height={12} />
          <rect x={210} y={56} width={110} height={12} />
          <rect x={540} y={54} width={130} height={12} />
          <rect x={780} y={66} width={120} height={12} />
        </g>
        <path d="M0 322 V262 H66 V244 H130 V228 H196 V246 H262 V270 H330 V254 H402 V238 H470 V256 H544 V274 H620 V256 H694 V240 H770 V260 H840 V246 H910 V264 H960 V322 Z" fill="#275b31" />
        <path d="M0 322 V286 H92 V272 H188 V288 H292 V276 H400 V290 H516 V276 H636 V292 H750 V278 H860 V294 H960 V322 Z" fill="#1d4828" />
        <g fill="#12351f">
          <rect x={28} y={238} width={36} height={86} />
          <rect x={44} y={214} width={22} height={30} />
          <rect x={668} y={244} width={40} height={78} />
          <rect x={686} y={222} width={20} height={26} />
          <rect x={914} y={238} width={36} height={86} />
          <rect x={928} y={216} width={18} height={28} />
        </g>
      </g>

      <g className="world-parallax world-parallax--mid">
        <JungleGiantTree x={90} baseY={336} height={332} seed={1} />
        <JungleGiantTree x={252} baseY={334} height={224} seed={2} />
        <JungleGiantTree x={906} baseY={342} height={382} seed={3} />
        <OakTree
          x={556}
          baseY={332}
          height={172}
          seed={21}
          trunk="#5e3322"
          trunkLight="#935737"
          trunkDark="#3b2016"
          leaf="#27653a"
          leafLight="#4e9a4e"
          leafDark="#184a2c"
        />
      </g>
      <JunglePavilion />

      <BlockGround
        topY={322}
        palette={{
          topLight: '#77a541',
          topMid: '#557a34',
          topDark: '#345321',
          dirt: '#3b291d',
          dirtLight: '#573d29',
          dirtDark: '#251910',
          speck: '#8a663e',
        }}
      />

      {/* Cachoeira e lagoa */}
      <g>
        <path d="M462 116 H480 V380 H452 Z" fill="#2f879e" opacity={0.75} />
        <rect x={466} y={120} width={8} height={256} fill="#64c4d6" opacity={0.7} />
        <rect x={470} y={132} width={4} height={236} fill="#d2f7ff" className="world-waterfall" />
        <rect x={456} y={160} width={8} height={70} fill="#9fe4ef" opacity={0.45} />
        <rect x={452} y={236} width={12} height={28} fill="#c5f2f8" opacity={0.4} />
        <Glow x={470} y={376} size={100} color="#8fdbe8" opacity={0.2} />
        <path d="M368 390 Q410 372 470 376 Q532 370 580 390 L572 420 H376 Z" fill="#1c4d5d" />
        <path d="M380 394 Q420 382 470 384 Q526 380 566 394 L560 414 H388 Z" fill="#2d7e96" />
        <g className="world-water-shimmer" fill="#a9edf6" opacity={0.65}>
          <rect x={404} y={392} width={34} height={4} />
          <rect x={456} y={400} width={48} height={4} />
          <rect x={518} y={392} width={28} height={3} />
          <rect x={430} y={410} width={58} height={3} />
          <rect x={502} y={412} width={22} height={3} />
        </g>
        <g fill="#5c4b2f">
          <rect x={452} y={386} width={30} height={8} />
          <rect x={488} y={384} width={18} height={10} />
          <rect x={544} y={388} width={22} height={8} />
        </g>
      </g>

      <JungleBloom />
      <SceneNpc npc="dryad" x={736} baseY={340} scale={1.85} />

      <g className="world-parallax world-parallax--near">
        <g fill="#2a5b29">
          <rect x={18} y={376} width={38} height={8} />
          <rect x={34} y={364} width={6} height={18} />
          <rect x={62} y={392} width={44} height={8} />
          <rect x={82} y={378} width={6} height={20} />
          <rect x={864} y={388} width={52} height={8} />
          <rect x={884} y={370} width={6} height={24} />
          <rect x={902} y={376} width={18} height={6} />
        </g>
        <PixelFlower x={124} y={366} petal="#f08a9f" center="#ffe08a" size={1.45} stem="#2e6b30" />
        <PixelFlower x={302} y={386} petal="#f6d55c" center="#e8804f" size={1.3} stem="#2e6b30" />
        <PixelFlower x={616} y={380} petal="#e85f8a" center="#ffe08a" size={1.35} stem="#2e6b30" />
        <PixelFlower x={844} y={372} petal="#f6d55c" center="#f08a9f" size={1.2} stem="#2e6b30" />
        <PixelMushroom x={202} y={386} cap="#c94d6e" capLight="#ff9ab2" stem="#e8dcc0" size={1.25} />
        <PixelMushroom x={652} y={390} cap="#e8903d" capLight="#ffc66e" stem="#e8dcc0" size={1} />
        <g fill="#356b35">
          <rect x={230} y={372} width={6} height={22} />
          <rect x={218} y={376} width={14} height={6} />
          <rect x={244} y={378} width={14} height={6} />
          <rect x={648} y={356} width={5} height={28} />
          <rect x={640} y={362} width={12} height={5} />
          <rect x={654} y={360} width={12} height={5} />
        </g>
        <g fill="#9fdc73" className="world-glow-pulse">
          <rect x={96} y={340} width={4} height={4} />
          <rect x={158} y={352} width={3} height={3} />
          <rect x={336} y={348} width={4} height={4} />
          <rect x={590} y={354} width={3} height={3} />
          <rect x={896} y={350} width={4} height={4} />
        </g>
      </g>

      <DriftMotes color="#c8f08a" count={15} yMin={150} yMax={400} seed={6} />
      <FallingParticles colors={['#7ab958', '#3f8a3e', '#f2d462']} count={10} seed={7} />
    </g>
  );
}
