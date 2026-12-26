import {
  BlockGround,
  DriftMotes,
  Glow,
  PixelMushroom,
  SceneNpc,
} from '../sceneKit';

function TwistedTree({
  x,
  baseY,
  height,
  flip = 1,
  seed = 0,
}: {
  x: number;
  baseY: number;
  height: number;
  flip?: number;
  seed?: number;
}) {
  const segments = 7;
  const topY = baseY - height * 0.78;
  return (
    <g>
      <rect x={x - 26} y={baseY - 8} width={24} height={8} fill="#1b1424" />
      <rect x={x + 2} y={baseY - 8} width={26} height={8} fill="#1b1424" />
      {Array.from({ length: segments }, (_, index) => {
        const t = index / (segments - 1);
        const sx = x + Math.sin(t * Math.PI * 1.15) * 24 * flip + t * 10 * flip;
        const sy = baseY - height * 0.78 * t;
        const width = 18 - t * 9;
        return (
          <g key={`twist-${index}`}>
            <rect x={sx - width / 2 - 2} y={sy - height * 0.14 - 2} width={width + 4} height={height * 0.14 + 4} fill="#17101f" />
            <rect x={sx - width / 2} y={sy - height * 0.14} width={width} height={height * 0.14 + 1} fill={index % 2 === 0 ? '#382c4c' : '#2d243d'} />
            <rect x={sx - width / 2 + 1} y={sy - height * 0.14} width={3} height={height * 0.12} fill="#55426c" opacity={0.8} />
          </g>
        );
      })}
      <g fill="#2d243d">
        <rect x={x - 54 * flip} y={topY + 18} width={56} height={7} transform={flip < 0 ? `translate(${x * 2} 0) scale(-1 1)` : undefined} />
        <rect x={x + 22 * flip} y={topY + 46} width={48} height={7} />
        <rect x={x - 64 * flip} y={baseY - height * 0.48} width={42} height={6} />
        <rect x={x + 18 * flip} y={baseY - height * 0.42} width={34} height={6} />
      </g>
      <g fill="#4d3568">
        <rect x={x - 48} y={topY - 8} width={58} height={22} />
        <rect x={x - 18} y={topY - 22} width={44} height={20} />
        <rect x={x + 8} y={topY + 2} width={54} height={16} />
        <rect x={x - 64} y={topY + 10} width={32} height={16} />
      </g>
      <g fill="#76509f">
        <rect x={x - 36} y={topY - 4} width={28} height={8} />
        <rect x={x - 8} y={topY - 18} width={20} height={7} />
        <rect x={x + 24} y={topY + 4} width={22} height={6} />
      </g>
      <g fill="#342347">
        <rect x={x - 26} y={baseY - height * 0.2} width={12} height={6} />
        <rect x={x + 14} y={topY + 24} width={10} height={5} />
      </g>
      {seed % 2 === 0 && (
        <rect x={x - 28} y={topY + 20} width={4} height={16} fill="#5e7f88" opacity={0.45} />
      )}
    </g>
  );
}

function CrookedShack() {
  return (
    <g transform="rotate(-1.3 710 330)">
      <rect x={608} y={338} width={212} height={10} fill="#09070f" opacity={0.55} />
      <rect x={626} y={318} width={178} height={24} fill="#17121f" />
      {Array.from({ length: 6 }, (_, index) => (
        <g key={`bs-${index}`}>
          <rect x={630 + index * 29} y={322 + (index % 2) * 8} width={26} height={8} fill={index % 2 === 0 ? '#4d3a62' : '#3a2b4c'} />
          <rect x={632 + index * 29} y={323 + (index % 2) * 8} width={12} height={2} fill="#6b5285" opacity={0.6} />
        </g>
      ))}
      <rect x={642} y={240} width={160} height={82} fill="#18111e" />
      <rect x={646} y={244} width={152} height={74} fill="#4d3a5c" />
      {Array.from({ length: 7 }, (_, index) => (
        <g key={`wall-${index}`}>
          <rect x={646} y={250 + index * 10} width={152} height={2} fill="#2f223b" />
          <rect x={650 + (index % 3) * 42} y={244 + index * 10} width={22} height={1} fill="#6e5584" opacity={0.5} />
        </g>
      ))}
      {/* Telhado inclinado e remendado */}
      <g>
        <rect x={626} y={218} width={192} height={8} fill="#100b17" />
        <rect x={632} y={226} width={180} height={8} fill="#231a30" />
        <rect x={640} y={234} width={164} height={8} fill="#3a294a" />
        <rect x={642} y={218} width={160} height={6} fill="#3d2b4f" />
        <rect x={650} y={224} width={22} height={4} fill="#6a4a85" />
        <rect x={718} y={230} width={34} height={4} fill="#5b3f75" />
        <rect x={768} y={220} width={18} height={4} fill="#6a4a85" />
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={`shingle-${i}`} x={652 + i * 19} y={219 + (i % 2) * 7} width={2} height={14} fill="#181020" />
        ))}
      </g>
      {/* Janela e cortinas penduradas */}
      <rect x={660} y={256} width={30} height={28} fill="#17101e" />
      <rect x={664} y={260} width={22} height={20} fill="#8f6bd1" className="world-window-glow" />
      <rect x={664} y={260} width={8} height={9} fill="#d8c2ff" opacity={0.6} />
      <rect x={674} y={260} width={2} height={20} fill="#2e203b" />
      <rect x={664} y={269} width={22} height={2} fill="#2e203b" />
      <rect x={704} y={268} width={34} height={56} fill="#130d19" />
      <rect x={708} y={272} width={26} height={52} fill="#3a2a46" />
      <rect x={708} y={272} width={26} height={3} fill="#5d436f" />
      <rect x={728} y={299} width={4} height={4} fill="#c297f0" />
      {/* Tecidos pendurados e lona roxa */}
      <rect x={744} y={250} width={12} height={34} fill="#6b4489" />
      <rect x={758} y={254} width={9} height={42} fill="#8b5dab" />
      <rect x={772} y={248} width={14} height={30} fill="#503568" />
      <rect x={744} y={280} width={12} height={3} fill="#b690d6" />
      <rect x={758} y={292} width={9} height={3} fill="#c8a6e6" />
      <rect x={772} y={274} width={14} height={3} fill="#a17bc2" />
      {/* Lanterna fria e placa torta */}
      <rect x={622} y={238} width={4} height={12} fill="#1a1224" />
      <rect x={616} y={250} width={16} height={20} fill="#130d1b" />
      <rect x={618} y={252} width={12} height={14} fill="#a27be0" />
      <rect x={621} y={256} width={6} height={8} fill="#f0e2ff" />
      <Glow x={624} y={260} size={82} color="#b486e8" opacity={0.28} />
      <rect x={782} y={240} width={4} height={10} fill="#140e1d" />
      <rect x={770} y={250} width={40} height={18} fill="#110b17" />
      <rect x={773} y={253} width={34} height={12} fill="#4f3866" />
      <rect x={787} y={256} width={7} height={7} fill="#d2a6ff" />
    </g>
  );
}

export function CorruptionBiome() {
  return (
    <g>
      <g className="world-parallax world-parallax--far">
        <path
          d="M0 312 V262 H44 V238 H84 V216 H112 V248 H144 V268 H196 V252 H238 V224 H268 V196 H296 V232 H326 V264 H392 V250 H430 V270 H520 V256 H566 V236 H602 V210 H640 V242 H690 V268 H750 V248 H800 V230 H842 V260 H900 V244 H960 V312 Z"
          fill="#2b2140"
        />
        <path
          d="M0 312 V280 H72 V266 H150 V282 H246 V268 H340 V284 H450 V270 H560 V284 H680 V268 H790 V284 H880 V270 H960 V312 Z"
          fill="#211932"
        />
        <g fill="#170f26">
          <rect x={104} y={258} width={22} height={54} />
          <rect x={112} y={226} width={6} height={36} />
          <rect x={118} y={242} width={16} height={5} />
          <rect x={624} y={250} width={20} height={62} />
          <rect x={632} y={216} width={5} height={38} />
          <rect x={636} y={232} width={18} height={5} />
          <rect x={904} y={264} width={18} height={48} />
          <rect x={911} y={236} width={5} height={32} />
        </g>
      </g>

      <g className="world-parallax world-parallax--mid">
        <TwistedTree x={92} baseY={326} height={226} flip={1} seed={1} />
        <TwistedTree x={272} baseY={330} height={164} flip={-1} seed={2} />
        <TwistedTree x={894} baseY={336} height={268} flip={-1} seed={3} />
        <TwistedTree x={548} baseY={330} height={150} flip={1} seed={4} />
        {/* Agulhas de ebonstone */}
        <g>
          <rect x={572} y={282} width={18} height={44} fill="#1a1226" />
          <rect x={577} y={258} width={8} height={30} fill="#312343" />
          <rect x={580} y={270} width={3} height={40} fill="#574072" />
          <rect x={596} y={294} width={14} height={32} fill="#251a34" />
          <rect x={600} y={280} width={5} height={18} fill="#45305d" />
        </g>
      </g>
      <CrookedShack />

      <BlockGround
        topY={318}
        palette={{
          topLight: '#8456ae',
          topMid: '#5f3b87',
          topDark: '#362154',
          dirt: '#2a2137',
          dirtLight: '#3b2e4e',
          dirtDark: '#1b1526',
          speck: '#6c518c',
        }}
      />

      {/* Abismo com orbe */}
      <g>
        <path d="M342 316 L372 332 L378 420 L486 420 L490 350 L516 316 Z" fill="#08050e" />
        <path d="M360 332 L380 344 L386 420 L470 420 L474 352 L492 332 Z" fill="#130c20" />
        <g fill="#2b1d40">
          <rect x={348} y={316} width={28} height={10} />
          <rect x={360} y={324} width={14} height={10} />
          <rect x={488} y={316} width={34} height={10} />
          <rect x={474} y={324} width={18} height={12} />
          <rect x={558} y={318} width={24} height={8} />
        </g>
        <Glow x={434} y={366} size={144} color="#b486e8" opacity={0.4} className="world-glow-pulse" />
        <rect x={422} y={356} width={24} height={20} fill="#6c46a5" />
        <rect x={426} y={350} width={16} height={32} fill="#8f63c8" />
        <rect x={430} y={354} width={8} height={18} fill="#e1c6ff" />
        <rect x={432} y={358} width={3} height={10} fill="#ffffff" opacity={0.8} />
        <g className="world-mist">
          <rect x={366} y={388} width={116} height={8} fill="#51356f" opacity={0.35} />
          <rect x={378} y={402} width={92} height={6} fill="#68458c" opacity={0.25} />
        </g>
        <g fill="#17101f">
          <rect x={366} y={334} width={10} height={8} />
          <rect x={378} y={346} width={8} height={14} />
          <rect x={470} y={338} width={12} height={8} />
          <rect x={468} y={350} width={8} height={14} />
        </g>
      </g>

      <SceneNpc npc="clothier" x={728} baseY={332} scale={1.8} />

      {/* Primeiro plano corrupto */}
      <g className="world-parallax world-parallax--near">
        <g fill="#1c1328">
          <rect x={34} y={376} width={48} height={26} />
          <rect x={46} y={364} width={26} height={14} />
          <rect x={118} y={392} width={40} height={18} />
          <rect x={852} y={378} width={60} height={30} />
          <rect x={870} y={366} width={30} height={14} />
        </g>
        <g fill="#4b3566">
          <rect x={40} y={376} width={30} height={4} />
          <rect x={56} y={366} width={14} height={3} />
          <rect x={860} y={378} width={38} height={4} />
          <rect x={876} y={368} width={18} height={3} />
        </g>
        <g fill="#3d2957">
          <rect x={190} y={352} width={4} height={26} />
          <rect x={184} y={362} width={10} height={4} />
          <rect x={196} y={356} width={10} height={4} />
          <rect x={604} y={376} width={4} height={28} />
          <rect x={598} y={388} width={10} height={4} />
        </g>
        <PixelMushroom x={142} y={364} cap="#7f57af" capLight="#c39bea" stem="#b9a8d2" size={1.35} />
        <PixelMushroom x={168} y={392} cap="#684892" capLight="#a680d0" stem="#a897c0" size={1} />
        <PixelMushroom x={810} y={366} cap="#7f57af" capLight="#c39bea" stem="#b9a8d2" size={1.2} />
        <g className="world-eyes" fill="#ffe08a">
          <rect x={236} y={378} width={5} height={5} />
          <rect x={248} y={378} width={5} height={5} />
          <rect x={240} y={378} width={2} height={2} fill="#1b0f1e" />
          <rect x={251} y={378} width={2} height={2} fill="#1b0f1e" />
          <rect x={676} y={392} width={4} height={4} />
          <rect x={686} y={392} width={4} height={4} />
        </g>
      </g>

      <DriftMotes color="#c9a1f5" count={14} yMin={170} yMax={396} seed={2} />
      <g className="world-mist world-mist--wide">
        <rect x={0} y={286} width={960} height={14} fill="#9b7bc2" opacity={0.13} />
        <rect x={180} y={300} width={620} height={10} fill="#b89ad8" opacity={0.1} />
      </g>
    </g>
  );
}
