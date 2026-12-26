import {
  BlockGround,
  CritterBunny,
  FallingParticles,
  Glow,
  OakTree,
  PixelChest,
  PixelFlower,
  PixelMushroom,
  SceneNpc,
  Torch,
} from '../sceneKit';

const ROOF_ROWS: Array<[number, number, number, number]> = [
  [0, 688, 54, 174],
  [1, 674, 82, 182],
  [2, 660, 110, 190],
  [3, 646, 138, 198],
  [4, 632, 166, 206],
  [5, 616, 198, 214],
  [6, 602, 226, 222],
];

function ForestShop() {
  return (
    <g>
      <rect x={592} y={340} width={234} height={14} fill="#0d160e" opacity={0.5} />
      {/* Fundação de pedra */}
      <rect x={612} y={318} width={206} height={26} fill="#1c211e" />
      {Array.from({ length: 7 }, (_, index) => (
        <g key={`foundation-${index}`}>
          <rect
            x={616 + index * 28}
            y={321 + (index % 2) * 9}
            width={25}
            height={9}
            fill={index % 3 === 0 ? '#6e7770' : '#59615c'}
          />
          <rect
            x={617 + index * 28}
            y={322 + (index % 2) * 9}
            width={13}
            height={2}
            fill="#8a938b"
            opacity={0.6}
          />
        </g>
      ))}

      {/* Parede de tábuas */}
      <rect x={622} y={236} width={186} height={86} fill="#1d130c" />
      <rect x={626} y={240} width={178} height={78} fill="#8a5a33" />
      {Array.from({ length: 8 }, (_, index) => (
        <g key={`plank-${index}`}>
          <rect x={626} y={244 + index * 9} width={178} height={2} fill="#5e3b21" />
          <rect x={628 + (index % 3) * 50} y={240 + index * 9} width={18} height={1} fill="#a97243" opacity={0.55} />
        </g>
      ))}
      <rect x={626} y={240} width={5} height={78} fill="#a97243" />
      <rect x={799} y={240} width={5} height={78} fill="#5a381e" />

      {/* Telhado em degraus de madeira */}
      {ROOF_ROWS.map(([row, x, wdt, y]) => {
        const height = row === 0 ? 8 : 8;
        return (
          <g key={`roof-${row}`}>
            <rect x={x - 3} y={y - 3} width={wdt + 6} height={height + 5} fill="#1b110c" />
            <rect x={x} y={y} width={wdt} height={height} fill={row % 2 === 0 ? '#7c452c' : '#693821'} />
            <rect x={x + 3} y={y} width={wdt - 6} height={2} fill="#a76640" />
            {Array.from({ length: Math.floor(wdt / 20) }, (_, plank) => (
              <rect
                key={`roof-tile-${row}-${plank}`}
                x={x + 6 + plank * 20}
                y={y + 3}
                width={2}
                height={height - 3}
                fill="#3e2115"
                opacity={0.75}
              />
            ))}
          </g>
        );
      })}
      <rect x={612} y={228} width={206} height={6} fill="#2b170f" />
      <rect x={618} y={228} width={194} height={2} fill="#b07745" />
      {/* Musgo no telhado */}
      <rect x={634} y={222} width={20} height={4} fill="#4d7a34" />
      <rect x={654} y={220} width={10} height={3} fill="#6a9a43" />
      <rect x={782} y={206} width={18} height={4} fill="#4d7a34" />
      <rect x={766} y={214} width={9} height={3} fill="#6a9a43" />

      {/* Chaminé e fumaça */}
      <rect x={768} y={142} width={28} height={74} fill="#1c1b18" />
      <rect x={772} y={146} width={20} height={68} fill="#66645c" />
      <rect x={776} y={152} width={4} height={62} fill="#858279" opacity={0.6} />
      <rect x={764} y={138} width={36} height={8} fill="#2a2823" />
      <rect x={768} y={140} width={28} height={4} fill="#8b877b" />
      <g fill="#d9d6cc" className="world-smoke-group">
        <rect x={780} y={128} width={8} height={8} opacity={0.35} className="world-smoke" />
        <rect x={786} y={114} width={10} height={10} opacity={0.28} className="world-smoke world-smoke--b" />
        <rect x={778} y={100} width={12} height={10} opacity={0.2} className="world-smoke world-smoke--c" />
      </g>

      {/* Porta e janelas iluminadas */}
      <rect x={672} y={268} width={42} height={66} fill="#21140c" />
      <rect x={676} y={272} width={34} height={62} fill="#55351d" />
      <rect x={679} y={276} width={28} height={22} fill="#70492a" />
      <rect x={679} y={302} width={28} height={28} fill="#49301b" />
      <rect x={694} y={306} width={4} height={4} fill="#ffd45e" />
      <rect x={688} y={284} width={10} height={12} fill="#ffd45e" opacity={0.7} />
      <rect x={691} y={287} width={4} height={6} fill="#fff3c4" />

      <g>
        <rect x={636} y={252} width={32} height={30} fill="#24160d" />
        <rect x={639} y={255} width={26} height={24} fill="#ffd45e" className="world-window-glow" />
        <rect x={639} y={255} width={10} height={10} fill="#fff3c4" opacity={0.85} />
        <rect x={651} y={255} width={2} height={24} fill="#3c2415" />
        <rect x={639} y={266} width={26} height={2} fill="#3c2415" />
        <rect x={632} y={284} width={40} height={4} fill="#6d4528" />
      </g>
      <g>
        <rect x={760} y={254} width={34} height={28} fill="#24160d" />
        <rect x={763} y={257} width={28} height={22} fill="#ffd45e" className="world-window-glow" />
        <rect x={763} y={257} width={9} height={9} fill="#fff3c4" opacity={0.85} />
        <rect x={776} y={257} width={2} height={22} fill="#3c2415" />
        <rect x={763} y={267} width={28} height={2} fill="#3c2415" />
        <rect x={756} y={284} width={42} height={4} fill="#6d4528" />
      </g>

      {/* Placa do empório */}
      <rect x={714} y={236} width={4} height={10} fill="#2a180e" />
      <rect x={736} y={236} width={4} height={10} fill="#2a180e" />
      <rect x={706} y={244} width={42} height={22} fill="#1c110a" />
      <rect x={709} y={247} width={36} height={16} fill="#8a5a2f" />
      <rect x={709} y={247} width={36} height={2} fill="#b77d47" />
      <rect x={724} y={250} width={7} height={7} fill="#e8b23a" />
      <rect x={726} y={252} width={3} height={3} fill="#8f6118" />
      <rect x={729} y={251} width={6} height={2} fill="#ffe08a" />

      {/* Pórtico e varanda */}
      <rect x={608} y={234} width={214} height={7} fill="#2b190f" />
      <rect x={612} y={236} width={206} height={2} fill="#a87243" />
      <rect x={608} y={248} width={9} height={92} fill="#28180e" />
      <rect x={611} y={248} width={4} height={90} fill="#774b2c" />
      <rect x={814} y={248} width={9} height={92} fill="#28180e" />
      <rect x={817} y={248} width={4} height={90} fill="#774b2c" />
      <rect x={608} y={338} width={214} height={14} fill="#21130b" />
      <rect x={610} y={338} width={210} height={9} fill="#8a5a33" />
      <rect x={610} y={338} width={210} height={2} fill="#bb8754" />
      {Array.from({ length: 6 }, (_, index) => (
        <rect key={`porch-${index}`} x={628 + index * 32} y={343} width={2} height={5} fill="#5a381e" />
      ))}

      {/* Lanternas do pórtico */}
      <rect x={604} y={250} width={2} height={12} fill="#2b190f" />
      <rect x={598} y={262} width={14} height={18} fill="#28180e" />
      <rect x={600} y={264} width={10} height={12} fill="#ffd45e" />
      <rect x={602} y={266} width={6} height={8} fill="#fff3c4" />
      <Glow x={605} y={270} size={74} color="#ffd45e" opacity={0.26} />
      <rect x={824} y={250} width={2} height={12} fill="#2b190f" />
      <rect x={818} y={262} width={14} height={18} fill="#28180e" />
      <rect x={820} y={264} width={10} height={12} fill="#ffd45e" />
      <rect x={822} y={266} width={6} height={8} fill="#fff3c4" />
      <Glow x={825} y={270} size={74} color="#ffd45e" opacity={0.26} />

      {/* Baú, barril e caixote no alpendre */}
      <PixelChest x={630} y={314} scale={0.8} />
      <g>
        <rect x={588} y={312} width={26} height={32} fill="#1e130c" />
        <rect x={591} y={314} width={20} height={28} fill="#6f4729" />
        <rect x={591} y={320} width={20} height={3} fill="#3f2816" />
        <rect x={591} y={334} width={20} height={3} fill="#3f2816" />
        <rect x={596} y={314} width={3} height={28} fill="#956438" />
        <rect x={591} y={324} width={20} height={5} fill="#e8b23a" opacity={0.22} />
      </g>
      <g>
        <rect x={820} y={316} width={28} height={28} fill="#1e130c" />
        <rect x={823} y={318} width={22} height={24} fill="#87572f" />
        <rect x={833} y={318} width={3} height={24} fill="#56361c" />
        <rect x={823} y={328} width={22} height={2} fill="#56361c" />
      </g>
    </g>
  );
}

export function ForestBiome() {
  return (
    <g>
      {/* Morros e copas distantes */}
      <g className="world-parallax world-parallax--far">
        <path
          d="M0 312 V248 H58 V232 H118 V218 H182 V238 H244 V262 H302 V246 H360 V222 H424 V202 H492 V224 H558 V250 H620 V232 H700 V214 H770 V234 H842 V220 H902 V240 H960 V312 Z"
          fill="#326e66"
        />
        <path
          d="M0 312 V272 H88 V254 H170 V268 H270 V250 H360 V272 H470 V258 H590 V274 H710 V250 H810 V268 H890 V256 H960 V312 Z"
          fill="#275c56"
        />
        <g fill="#1c4640">
          <rect x={22} y={268} width={38} height={44} />
          <rect x={32} y={252} width={18} height={18} />
          <rect x={204} y={274} width={34} height={38} />
          <rect x={214} y={260} width={14} height={16} />
          <rect x={362} y={272} width={42} height={40} />
          <rect x={374} y={256} width={18} height={18} />
          <rect x={604} y={274} width={36} height={38} />
          <rect x={614} y={258} width={16} height={18} />
          <rect x={720} y={272} width={46} height={40} />
          <rect x={734} y={254} width={18} height={20} />
          <rect x={882} y={270} width={32} height={42} />
          <rect x={892} y={256} width={12} height={16} />
        </g>
      </g>

      {/* Árvores médias */}
      <g className="world-parallax world-parallax--mid">
        <OakTree x={96} baseY={326} height={240} seed={1} />
        <OakTree x={248} baseY={330} height={196} seed={2} />
        <OakTree x={476} baseY={326} height={154} seed={3} />
        <OakTree x={566} baseY={330} height={146} seed={4} />
        <OakTree x={900} baseY={342} height={300} seed={5} />
        <rect x={814} y={170} width={16} height={4} fill="#4a7f3d" />
        <rect x={828} y={196} width={18} height={4} fill="#4a7f3d" />
        <rect x={548} y={228} width={12} height={4} fill="#4a7f3d" />
      </g>
      <ForestShop />

      {/* Chão de terra e grama */}
      <BlockGround
        topY={318}
        palette={{
          topLight: '#86c153',
          topMid: '#5f9a3e',
          topDark: '#37622a',
          dirt: '#69492a',
          dirtLight: '#805b36',
          dirtDark: '#472f1c',
          speck: '#b59162',
        }}
      />
      <path d="M0 318 H960 V326 H0 Z" fill="#234d24" opacity={0.18} />

      {/* Personagens e placa */}
      <SceneNpc npc="guide" x={466} baseY={330} scale={1.72} />
      <SceneNpc npc="merchant" x={750} baseY={340} scale={2} />
      <g>
        <rect x={526} y={300} width={6} height={34} fill="#3d2817" />
        <rect x={519} y={298} width={36} height={16} fill="#1f140c" />
        <rect x={522} y={301} width={30} height={10} fill="#a06a3d" />
        <rect x={524} y={304} width={5} height={4} fill="#e8b23a" />
        <rect x={534} y={303} width={14} height={2} fill="#ffe08a" />
        <rect x={534} y={307} width={10} height={2} fill="#6b4525" />
      </g>

      {/* Tochas extras na trilha */}
      <Torch x={402} y={330} scale={0.9} />
      <Torch x={584} y={332} scale={0.85} />

      {/* Primeiro plano: flores, cogumelos, pedras e coelho */}
      <g className="world-parallax world-parallax--near">
        <PixelFlower x={130} y={344} petal="#f4c84f" size={1.3} />
        <PixelFlower x={166} y={366} petal="#f08a9f" size={1.1} />
        <PixelFlower x={286} y={350} petal="#f4f0e6" size={1.2} />
        <PixelFlower x={328} y={382} petal="#e8b23a" size={1.4} />
        <PixelFlower x={692} y={372} petal="#f08a9f" size={1.3} />
        <PixelFlower x={866} y={358} petal="#f4c84f" size={1.2} />
        <PixelFlower x={914} y={382} petal="#f4f0e6" size={1.5} />
        <PixelMushroom x={388} y={376} cap="#c8553d" capLight="#f08a6f" size={1.3} />
        <PixelMushroom x={414} y={390} cap="#b94a36" capLight="#e47b63" size={0.9} />
        <PixelMushroom x={188} y={394} cap="#c8553d" capLight="#f08a6f" size={1.5} />
        <g>
          <rect x={72} y={382} width={34} height={16} fill="#4c4d44" />
          <rect x={78} y={376} width={22} height={8} fill="#6c6e61" />
          <rect x={82} y={378} width={12} height={3} fill="#959785" />
          <rect x={100} y={392} width={8} height={6} fill="#363830" />
        </g>
        <CritterBunny x={358} baseY={384} scale={1.45} />
        <g fill="#4e8e3c">
          <rect x={12} y={342} width={16} height={4} />
          <rect x={20} y={336} width={4} height={10} />
          <rect x={548} y={352} width={18} height={4} />
          <rect x={556} y={345} width={4} height={11} />
          <rect x={898} y={348} width={18} height={4} />
          <rect x={906} y={341} width={4} height={11} />
        </g>
      </g>

      {/* Folhas ao vento e vaga-lumes à noite */}
      <FallingParticles
        colors={['#7fbb4d', '#d7a33d', '#5a963c', '#e1c267']}
        count={12}
        seed={3}
      />
      <g className="world-night-creatures">
        {[
          [322, 268, 4],
          [356, 304, 3],
          [510, 252, 3],
          [596, 286, 4],
          [662, 316, 3],
          [846, 290, 3],
          [886, 252, 4],
        ].map(([x, y, size], index) => (
          <rect
            key={`firefly-${index}`}
            x={x}
            y={y}
            width={size}
            height={size}
            fill="#ffe58a"
            className="world-firefly"
            style={{ animationDelay: `${index * 420}ms` }}
          />
        ))}
      </g>
    </g>
  );
}
