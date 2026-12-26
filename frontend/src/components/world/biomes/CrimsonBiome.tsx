import {
  BlockGround,
  DriftMotes,
  Glow,
  PixelMushroom,
  SceneNpc,
} from '../sceneKit';

function CrimsonTree({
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
  const topY = baseY - height;
  const trunkW = Math.max(18, Math.round(height * 0.1));
  const half = Math.round(height * 0.31);
  return (
    <g>
      <rect x={x - trunkW / 2 - 3} y={topY + height * 0.34} width={trunkW + 6} height={height * 0.66 + 3} fill="#210d11" />
      <rect x={x - trunkW / 2} y={topY + height * 0.35} width={trunkW} height={height * 0.65} fill="#6b2a2c" />
      <rect x={x - trunkW / 2 + 3} y={topY + height * 0.36} width={5} height={height * 0.6} fill="#a04742" />
      <rect x={x + trunkW / 2 - 6} y={topY + height * 0.4} width={4} height={height * 0.57} fill="#42171c" />
      <rect x={x - 4} y={topY + height * 0.5} width={8} height={height * 0.2} fill="#d05b52" opacity={0.55} />
      <rect x={x - 5} y={topY + height * 0.68} width={4} height={height * 0.16} fill="#d05b52" opacity={0.4} />
      <rect x={x - 14} y={topY + height * 0.34} width={14} height={8} fill="#4e1d21" />
      <rect x={x + trunkW / 2} y={topY + height * 0.42} width={18} height={8} fill="#4e1d21" />
      <g fill="#6d2228">
        <rect x={x - half * 0.72} y={topY + height * 0.14} width={half * 1.44} height={height * 0.19} />
        <rect x={x - half} y={topY + height * 0.25} width={half * 2} height={height * 0.17} />
        <rect x={x - half * 0.5} y={topY + height * 0.05} width={half} height={height * 0.14} />
      </g>
      <g fill="#b53c3d">
        <rect x={x - half * 0.56} y={topY + height * 0.14} width={half * 0.8} height={height * 0.07} />
        <rect x={x - half * 0.84} y={topY + height * 0.26} width={half * 0.62} height={height * 0.06} />
        <rect x={x + half * 0.18} y={topY + height * 0.31} width={half * 0.48} height={height * 0.05} />
      </g>
      <g fill="#db6a5b" opacity={0.75}>
        <rect x={x - half * 0.42} y={topY + height * 0.085} width={half * 0.36} height={height * 0.04} />
        <rect x={x + half * 0.24} y={topY + height * 0.2} width={half * 0.28} height={height * 0.035} />
      </g>
      <g fill="#42171c">
        <rect x={x - half * 0.34} y={topY + height * 0.23} width={half * 0.2} height={height * 0.08} />
        <rect x={x + half * 0.14} y={topY + height * 0.36} width={half * 0.2} height={height * 0.08} />
      </g>
      {seed % 2 === 0 && (
        <>
          <rect x={x - half - 8} y={topY + height * 0.34} width={4} height={30} fill="#8f3237" />
          <rect x={x + half + 2} y={topY + height * 0.3} width={4} height={24} fill="#70272d" />
        </>
      )}
    </g>
  );
}

function CrimsonHeart() {
  return (
    <g className="world-heart">
      <Glow x={466} y={370} size={190} color="#ff756b" opacity={0.4} />
      <g fill="#5c1620">
        <rect x={432} y={346} width={68} height={34} />
        <rect x={440} y={336} width={52} height={54} />
        <rect x={420} y={354} width={92} height={18} />
      </g>
      <g fill="#c7333e">
        <rect x={436} y={350} width={60} height={28} />
        <rect x={444} y={340} width={44} height={48} />
        <rect x={428} y={356} width={76} height={14} />
      </g>
      <g fill="#ff7b73">
        <rect x={444} y={354} width={26} height={10} />
        <rect x={450} y={348} width={14} height={22} />
        <rect x={432} y={360} width={10} height={6} />
      </g>
      <rect x={452} y={352} width={10} height={10} fill="#ffd1c9" />
      <g fill="#7e222c">
        <rect x={458} y={378} width={16} height={10} />
        <rect x={464} y={388} width={4} height={26} />
        <rect x={446} y={386} width={4} height={18} />
        <rect x={476} y={386} width={4} height={20} />
      </g>
    </g>
  );
}

function CrimsonOutpost() {
  return (
    <g>
      <rect x={604} y={342} width={222} height={12} fill="#15080c" opacity={0.55} />
      {/* Base de tijolos carmesim */}
      <rect x={626} y={318} width={182} height={28} fill="#230d12" />
      {Array.from({ length: 6 }, (_, index) => (
        <g key={`crim-brick-${index}`}>
          <rect x={631 + index * 29} y={322 + (index % 2) * 9} width={26} height={8} fill={index % 2 ? '#762b32' : '#8f3539'} />
          <rect x={633 + index * 29} y={323 + (index % 2) * 9} width={13} height={2} fill="#b55754" opacity={0.6} />
        </g>
      ))}
      {/* Parede de madeira escura com reforço de estacas */}
      <rect x={640} y={236} width={156} height={86} fill="#1b0d10" />
      <rect x={644} y={240} width={148} height={78} fill="#573326" />
      {Array.from({ length: 8 }, (_, index) => (
        <g key={`crim-plank-${index}`}>
          <rect x={644} y={246 + index * 9} width={148} height={2} fill="#331b15" />
          <rect x={646 + (index % 4) * 34} y={240 + index * 9} width={16} height={1} fill="#8a5538" opacity={0.6} />
        </g>
      ))}
      {[630, 702, 776, 808].map((px) => (
        <g key={`post-${px}`}>
          <rect x={px} y={206} width={9} height={118} fill="#160b0e" />
          <rect x={px + 2} y={208} width={4} height={114} fill={px === 702 ? '#6b3a29' : '#704130'} />
          <rect x={px + 2} y={208} width={2} height={112} fill="#3b1e17" />
        </g>
      ))}
      <rect x={620} y={230} width={196} height={10} fill="#180c0f" />
      <rect x={624} y={232} width={188} height={4} fill="#7c4630" />
      {/* Telhado vermelho em degraus */}
      {[
        [676, 104, 184],
        [660, 136, 192],
        [644, 168, 200],
        [628, 204, 208],
      ].map(([x, width, y], index) => (
        <g key={`crim-roof-${index}`}>
          <rect x={x - 3} y={y - 3} width={width + 6} height={14} fill="#1a090c" />
          <rect x={x} y={y} width={width} height={9} fill={index % 2 ? '#96362f' : '#7a2829'} />
          <rect x={x + 4} y={y} width={width - 8} height={2} fill="#cf5e4e" opacity={0.75} />
          {Array.from({ length: Math.floor(width / 22) }, (_, tile) => (
            <rect key={`tile-${index}-${tile}`} x={x + 8 + tile * 22} y={y + 3} width={2} height={6} fill="#441419" />
          ))}
        </g>
      ))}
      {/* Porta, janela e placa de armas */}
      <rect x={674} y={270} width={38} height={62} fill="#150a0c" />
      <rect x={678} y={274} width={30} height={58} fill="#3f2319" />
      <rect x={678} y={274} width={30} height={3} fill="#7a4830" />
      <rect x={698} y={302} width={4} height={4} fill="#ffd45e" />
      <rect x={650} y={254} width={26} height={24} fill="#180b0e" />
      <rect x={653} y={257} width={20} height={18} fill="#ffc06a" className="world-window-glow" />
      <rect x={653} y={257} width={8} height={8} fill="#fff0c2" />
      <rect x={662} y={257} width={2} height={18} fill="#3b1c16" />
      <rect x={653} y={265} width={20} height={2} fill="#3b1c16" />
      <rect x={760} y={254} width={28} height={24} fill="#180b0e" />
      <rect x={763} y={257} width={22} height={18} fill="#ffc06a" className="world-window-glow" />
      <rect x={763} y={257} width={8} height={8} fill="#fff0c2" />
      <rect x={774} y={257} width={2} height={18} fill="#3b1c16" />
      <rect x={763} y={265} width={22} height={2} fill="#3b1c16" />
      {/* Estandarte com lâmina cruzada */}
      <rect x={734} y={244} width={28} height={38} fill="#1b0b0e" />
      <rect x={737} y={247} width={22} height={32} fill="#a93531" />
      <rect x={737} y={277} width={6} height={5} fill="#a93531" />
      <rect x={753} y={277} width={6} height={5} fill="#a93531" />
      <rect x={746} y={252} width={4} height={20} fill="#f3d9b0" />
      <rect x={742} y={262} width={12} height={4} fill="#f3d9b0" />
      <rect x={745} y={270} width={6} height={5} fill="#e8b23a" />
      {/* Lanterna quente */}
      <rect x={610} y={252} width={2} height={12} fill="#180b0e" />
      <rect x={604} y={264} width={14} height={18} fill="#1c0d0e" />
      <rect x={606} y={266} width={10} height={12} fill="#ffc857" />
      <rect x={608} y={268} width={6} height={8} fill="#fff3c4" />
      <Glow x={611} y={272} size={78} color="#ffb15c" opacity={0.28} />
      {/* Barricada e caixote */}
      <g>
        <rect x={576} y={288} width={8} height={56} fill="#1b0d0d" />
        <rect x={578} y={290} width={4} height={52} fill="#6e3a27" />
        <rect x={588} y={296} width={8} height={48} fill="#1b0d0d" />
        <rect x={590} y={298} width={4} height={44} fill="#7d452e" />
        <rect x={572} y={302} width={28} height={6} fill="#53291d" />
        <rect x={572} y={322} width={28} height={6} fill="#53291d" />
      </g>
    </g>
  );
}

export function CrimsonBiome() {
  return (
    <g>
      <g className="world-parallax world-parallax--far">
        <path
          d="M0 312 V250 H52 V236 H110 V224 H164 V242 H220 V264 H286 V248 H348 V230 H406 V210 H468 V234 H530 V256 H604 V238 H670 V222 H738 V244 H804 V228 H872 V248 H960 V312 Z"
          fill="#5b2230"
        />
        <path
          d="M0 312 V274 H88 V260 H176 V274 H264 V258 H360 V276 H460 V262 H566 V278 H668 V260 H772 V276 H868 V262 H960 V312 Z"
          fill="#411a26"
        />
        <g fill="#2f111b">
          <rect x={58} y={262} width={20} height={50} />
          <rect x={66} y={234} width={6} height={34} />
          <rect x={302} y={258} width={18} height={54} />
          <rect x={309} y={232} width={5} height={32} />
          <rect x={704} y={252} width={20} height={60} />
          <rect x={712} y={226} width={6} height={36} />
          <rect x={718} y={242} width={16} height={4} />
          <rect x={890} y={260} width={18} height={52} />
          <rect x={897} y={236} width={5} height={30} />
        </g>
        {/* Costelas de pedra viva */}
        <g fill="#7e2d37" opacity={0.6}>
          <rect x={390} y={218} width={10} height={94} />
          <rect x={406} y={230} width={8} height={82} />
          <rect x={422} y={242} width={6} height={70} />
          <rect x={520} y={224} width={8} height={88} />
          <rect x={536} y={238} width={7} height={74} />
        </g>
      </g>

      <g className="world-parallax world-parallax--mid">
        <CrimsonTree x={88} baseY={328} height={230} seed={1} />
        <CrimsonTree x={258} baseY={332} height={166} seed={2} />
        <CrimsonTree x={892} baseY={340} height={278} seed={3} />
        <CrimsonTree x={552} baseY={330} height={132} seed={4} />
      </g>
      <CrimsonOutpost />

      <BlockGround
        topY={318}
        palette={{
          topLight: '#e0605a',
          topMid: '#b23d43',
          topDark: '#6a1e27',
          dirt: '#4b1d25',
          dirtLight: '#682b32',
          dirtDark: '#301017',
          speck: '#9a4a4a',
        }}
      />

      {/* Cavidade com coração carmesim */}
      <g>
        <path d="M350 316 L386 334 L390 420 L546 420 L552 350 L582 316 Z" fill="#12070b" />
        <path d="M372 334 L398 346 L402 420 L534 420 L540 354 L560 334 Z" fill="#1e0e15" />
        <g fill="#5b1d28">
          <rect x={356} y={316} width={28} height={8} />
          <rect x={368} y={324} width={14} height={8} />
          <rect x={556} y={316} width={30} height={8} />
          <rect x={544} y={324} width={14} height={8} />
        </g>
        <CrimsonHeart />
        <g fill="#2f121a">
          <rect x={384} y={344} width={8} height={14} />
          <rect x={540} y={352} width={8} height={16} />
          <rect x={530} y={384} width={8} height={18} />
        </g>
      </g>

      <SceneNpc npc="armsDealer" x={738} baseY={334} scale={1.85} />

      <g className="world-parallax world-parallax--near">
        <g fill="#2a1018">
          <rect x={30} y={378} width={46} height={26} />
          <rect x={44} y={366} width={22} height={14} />
          <rect x={858} y={380} width={56} height={28} />
          <rect x={876} y={368} width={24} height={14} />
        </g>
        <g fill="#b23d43">
          <rect x={36} y={378} width={28} height={4} />
          <rect x={52} y={368} width={12} height={3} />
          <rect x={866} y={380} width={34} height={4} />
          <rect x={880} y={370} width={16} height={3} />
        </g>
        <g>
          <rect x={132} y={366} width={5} height={26} fill="#3e1720" />
          <rect x={124} y={378} width={12} height={5} fill="#3e1720" />
          <rect x={134} y={370} width={12} height={5} fill="#3e1720" />
          <rect x={600} y={378} width={5} height={26} fill="#3e1720" />
          <rect x={592} y={388} width={12} height={5} fill="#3e1720" />
        </g>
        <PixelMushroom x={204} y={370} cap="#e0655f" capLight="#ffb3a6" stem="#e0b6a6" size={1.3} />
        <PixelMushroom x={180} y={396} cap="#b8403f" capLight="#f28b7e" stem="#d8a696" size={0.95} />
        <g className="world-eyes" fill="#ffd978">
          <rect x={720} y={392} width={4} height={4} />
          <rect x={730} y={392} width={4} height={4} />
          <rect x={66} y={360} width={4} height={4} />
          <rect x={76} y={360} width={4} height={4} />
        </g>
      </g>

      <DriftMotes color="#ff9c8e" count={14} yMin={170} yMax={398} seed={4} />
      <g className="world-mist world-mist--wide">
        <rect x={0} y={284} width={960} height={12} fill="#b23d47" opacity={0.12} />
        <rect x={290} y={304} width={420} height={8} fill="#d06a5c" opacity={0.08} />
      </g>
    </g>
  );
}
