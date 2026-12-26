import {
  BlockGround,
  CrystalSpire,
  DriftMotes,
  Glow,
  PixelChest,
  PixelMushroom,
  SceneNpc,
  Torch,
} from '../sceneKit';

function CaveWall() {
  const cols = 16;
  const rows = 11;
  const tileW = 60;
  const tileH = 40;
  return (
    <g>
      <rect width={960} height={420} fill="#1a1624" />
      {Array.from({ length: rows }, (_, row) =>
        Array.from({ length: cols }, (_, col) => {
          const variant = (col * 7 + row * 5 + col * row) % 6;
          const fill =
            variant === 0
              ? '#2f293c'
              : variant === 1
                ? '#252030'
                : variant === 2
                  ? '#211c2b'
                  : variant === 3
                    ? '#332c41'
                    : '#1d1927';
          return (
            <g key={`cave-tile-${row}-${col}`}>
              <rect
                x={col * tileW + (row % 2) * 18 - 18}
                y={row * tileH}
                width={tileW}
                height={tileH}
                fill={fill}
              />
              <rect
                x={col * tileW + (row % 2) * 18 - 18}
                y={row * tileH}
                width={tileW}
                height={2}
                fill="#120f19"
                opacity={0.8}
              />
              {variant === 0 && (
                <rect
                  x={col * tileW + (row % 2) * 18 - 10}
                  y={row * tileH + 9}
                  width={18}
                  height={3}
                  fill="#4a4159"
                  opacity={0.5}
                />
              )}
            </g>
          );
        }),
      )}
    </g>
  );
}

function OreCluster({
  x,
  y,
  base,
  light,
  dark,
  seed = 0,
  className,
}: {
  x: number;
  y: number;
  base: string;
  light: string;
  dark: string;
  seed?: number;
  className?: string;
}) {
  return (
    <g className={className}>
      <rect x={x} y={y} width={28} height={22} fill="#17141f" />
      <rect x={x + 3} y={y + 3} width={12} height={9} fill={base} />
      <rect x={x + 16} y={y + 7} width={9} height={11} fill={base} />
      <rect x={x + 6} y={y + 14} width={10} height={5} fill={dark} />
      <rect x={x + 5} y={y + 4} width={5} height={4} fill={light} />
      <rect x={x + 18} y={y + 8} width={4} height={4} fill={light} />
      <rect x={x + 11} y={y + 15} width={4} height={3} fill={dark} />
      {seed % 2 === 0 && (
        <rect
          x={x + 20}
          y={y + 4}
          width={3}
          height={3}
          fill="#fff6d6"
          className="world-sparkle"
          style={{ animationDelay: `${seed * 380}ms` }}
        />
      )}
    </g>
  );
}

function MineCart() {
  return (
    <g>
      <rect x={232} y={354} width={64} height={8} fill="#18141d" />
      <rect x={238} y={362} width={52} height={20} fill="#232b31" />
      <rect x={242} y={365} width={44} height={14} fill="#586973" />
      <rect x={246} y={368} width={24} height={4} fill="#8fa3ad" />
      <rect x={242} y={365} width={4} height={14} fill="#7d919c" />
      <rect x={282} y={365} width={4} height={14} fill="#39454d" />
      <rect x={250} y={350} width={10} height={9} fill="#d9864f" />
      <rect x={262} y={352} width={12} height={8} fill="#8c55c7" />
      <rect x={274} y={354} width={8} height={6} fill="#6c7b84" />
      <g fill="#12161a">
        <rect x={242} y={378} width={14} height={14} />
        <rect x={272} y={378} width={14} height={14} />
      </g>
      <g fill="#75858f">
        <rect x={246} y={382} width={6} height={6} />
        <rect x={276} y={382} width={6} height={6} />
      </g>
    </g>
  );
}

function UndergroundCabin() {
  return (
    <g>
      <rect x={612} y={364} width={236} height={10} fill="#0b0910" opacity={0.55} />
      <rect x={626} y={318} width={202} height={46} fill="#1b1723" />
      {Array.from({ length: 7 }, (_, index) =>
        Array.from({ length: 2 }, (_, row) => (
          <g key={`cabin-stone-${index}-${row}`}>
            <rect
              x={630 + index * 28 + row * 14}
              y={322 + row * 20}
              width={26}
              height={18}
              fill={(index + row) % 3 === 0 ? '#5f586d' : index % 2 === 0 ? '#514b5e' : '#454052'}
            />
            <rect
              x={632 + index * 28 + row * 14}
              y={324 + row * 20}
              width={12}
              height={2}
              fill="#8a8298"
              opacity={0.5}
            />
          </g>
        )),
      )}
      {/* Parede de tábuas e vigas */}
      <rect x={628} y={240} width={190} height={82} fill="#17121c" />
      <rect x={632} y={244} width={182} height={74} fill="#624a3c" />
      {Array.from({ length: 7 }, (_, index) => (
        <g key={`cabin-plank-${index}`}>
          <rect x={632} y={250 + index * 10} width={182} height={2} fill="#3b2b25" />
          <rect x={636 + (index % 3) * 58} y={244 + index * 10} width={22} height={1} fill="#8a6d58" opacity={0.55} />
        </g>
      ))}
      {[632, 688, 756, 804].map((px) => (
        <g key={`cabin-beam-${px}`}>
          <rect x={px} y={240} width={9} height={82} fill="#251a18" />
          <rect x={px + 2} y={242} width={4} height={78} fill="#765b48" />
        </g>
      ))}
      {/* Teto reforçado de ardósia e madeira */}
      <rect x={616} y={226} width={214} height={18} fill="#15111b" />
      <rect x={620} y={230} width={206} height={10} fill="#4b4056" />
      <rect x={622} y={230} width={202} height={3} fill="#71647f" />
      <rect x={628} y={234} width={190} height={4} fill="#2c2435" />
      {/* Janelas quentes e porta */}
      {[650, 768].map((wx, index) => (
        <g key={`mine-window-${index}`}>
          <rect x={wx} y={270} width={30} height={28} fill="#1c1318" />
          <rect x={wx + 3} y={273} width={24} height={22} fill="#ffc46a" className="world-window-glow" />
          <rect x={wx + 3} y={273} width={8} height={8} fill="#fff1c2" />
          <rect x={wx + 14} y={273} width={2} height={22} fill="#3c2b26" />
          <rect x={wx + 3} y={283} width={24} height={2} fill="#3c2b26" />
        </g>
      ))}
      <rect x={704} y={274} width={38} height={54} fill="#181017" />
      <rect x={708} y={278} width={30} height={50} fill="#4f3b30" />
      <rect x={708} y={278} width={30} height={3} fill="#8d6f58" />
      <rect x={724} y={286} width={10} height={12} fill="#ffc46a" opacity={0.85} />
      <rect x={732} y={306} width={4} height={4} fill="#ffd06a" />
      {/* Estante, baú e lanterna */}
      <rect x={654} y={326} width={32} height={18} fill="#211614" />
      <rect x={657} y={329} width={26} height={12} fill="#6c4a35" />
      <rect x={657} y={334} width={26} height={2} fill="#3d291e" />
      <rect x={661} y={324} width={6} height={5} fill="#e8b23a" />
      <rect x={670} y={326} width={5} height={3} fill="#8fd0e6" />
      <PixelChest x={788} y={304} scale={0.85} />
      <rect x={636} y={252} width={2} height={12} fill="#1c1318" />
      <rect x={630} y={264} width={14} height={18} fill="#1c1318" />
      <rect x={632} y={266} width={10} height={12} fill="#ffd06a" />
      <rect x={634} y={268} width={6} height={8} fill="#fff3c4" />
      <Glow x={637} y={272} size={84} color="#ffd06a" opacity={0.3} />
    </g>
  );
}

export function CavernsBiome() {
  return (
    <g>
      <CaveWall />

      {/* Abertura no teto com o céu atual */}
      <g>
        <rect x={44} y={0} width={128} height={28} fill="var(--sky-top)" />
        <rect x={44} y={28} width={128} height={26} fill="var(--sky-mid)" />
        <rect x={44} y={54} width={128} height={30} fill="var(--sky-horizon)" />
        <path d="M44 0 H172 V82 L44 62 Z" fill="var(--sky-glow)" opacity={0.25} />
        <path
          d="M44 0 L172 0 L332 358 L150 378 Z"
          fill="#d2ebff"
          className="world-shaft"
        />
      </g>

      {/* Silhueta de túnel profundo à esquerda */}
      <g>
        <path d="M68 360 V276 Q126 208 214 212 Q302 214 358 272 Q392 304 404 360 Z" fill="#0d0b14" />
        <path d="M102 360 V286 Q152 232 214 234 Q278 236 322 284 Q348 312 356 360 Z" fill="#151220" />
        <path d="M142 360 V300 Q174 262 214 262 Q254 264 280 298 Q294 326 298 360 Z" fill="#1d192b" />
        <g fill="#2f2940">
          <rect x={84} y={264} width={8} height={28} />
          <rect x={82} y={280} width={12} height={4} />
          <rect x={344} y={274} width={8} height={24} />
          <rect x={338} y={288} width={10} height={4} />
        </g>
        <Glow x={214} y={332} size={94} color="#7fd7e8" opacity={0.18} />
        <g fill="#6cc3d5" opacity={0.75}>
          <rect x={194} y={334} width={5} height={10} />
          <rect x={222} y={342} width={4} height={8} />
          <rect x={238} y={332} width={3} height={9} />
        </g>
      </g>

      {/* Teto rochoso e estalactites */}
      <path
        d="M0 0 H44 V54 H30 V96 H46 V134 H20 V176 H0 Z"
        fill="#17131f"
      />
      <path
        d="M172 0 H960 V176 H916 V142 H874 V188 H822 V128 H768 V166 H714 V112 H654 V150 H602 V102 H540 V140 H488 V94 H432 V130 H378 V84 H328 V114 H280 V74 H236 V104 H206 V58 H172 Z"
        fill="#17131f"
      />
      <g fill="#2a2436">
        <rect x={0} y={54} width={8} height={80} />
        <rect x={28} y={96} width={10} height={40} />
        <rect x={182} y={42} width={20} height={14} />
        <rect x={236} y={96} width={26} height={8} />
        <rect x={328} y={108} width={28} height={8} />
        <rect x={432} y={124} width={30} height={8} />
        <rect x={540} y={134} width={32} height={8} />
        <rect x={654} y={144} width={30} height={8} />
        <rect x={768} y={160} width={26} height={8} />
        <rect x={874} y={180} width={28} height={8} />
      </g>
      <g fill="#3d344d">
        <rect x={70} y={56} width={12} height={20} />
        <rect x={140} y={60} width={18} height={8} />
        <rect x={250} y={62} width={10} height={12} />
        <rect x={480} y={82} width={12} height={10} />
        <rect x={718} y={100} width={14} height={10} />
        <rect x={908} y={132} width={14} height={10} />
      </g>
      {/* Moldura de pedra na abertura do teto */}
      <g fill="#3b3247">
        <rect x={38} y={42} width={10} height={22} />
        <rect x={170} y={48} width={10} height={22} />
        <rect x={40} y={72} width={16} height={10} />
        <rect x={160} y={74} width={18} height={10} />
        <rect x={56} y={80} width={12} height={6} />
        <rect x={148} y={82} width={12} height={6} />
      </g>

      {/* Veios de minério na parede */}
      <OreCluster x={286} y={154} base="#d9864f" light="#ffc18c" dark="#8f4c2d" seed={1} />
      <OreCluster x={414} y={188} base="#c7b276" light="#fff0b8" dark="#7d6a3e" seed={2} />
      <OreCluster x={864} y={290} base="#d9a72e" light="#ffe692" dark="#8e671b" seed={3} />
      <OreCluster x={578} y={174} base="#9b6bcf" light="#d9b5ff" dark="#573a80" seed={4} />
      <OreCluster x={904} y={170} base="#bfc9cf" light="#f1f8fb" dark="#6d7a82" seed={5} />
      <OreCluster x={196} y={318} base="#d9864f" light="#ffc18c" dark="#8f4c2d" seed={6} />

      {/* Estrutura de mina e trilhos */}
      <g>
        <rect x={462} y={192} width={16} height={168} fill="#1e1614" />
        <rect x={466} y={194} width={8} height={164} fill="#70513b" />
        <rect x={548} y={192} width={16} height={168} fill="#1e1614" />
        <rect x={552} y={194} width={8} height={164} fill="#70513b" />
        <rect x={454} y={186} width={118} height={16} fill="#1e1614" />
        <rect x={458} y={188} width={110} height={10} fill="#7a5940" />
        <rect x={458} y={188} width={110} height={3} fill="#a17a5a" />
        <rect x={466} y={204} width={10} height={40} fill="#4c3628" transform="rotate(-28 466 204)" />
        <rect x={550} y={204} width={10} height={40} fill="#4c3628" transform="rotate(28 550 204)" />
      </g>

      {/* Chão de pedra */}
      <BlockGround
        topY={358}
        palette={{
          topLight: '#514b60',
          topMid: '#3b3648',
          topDark: '#282331',
          dirt: '#292532',
          dirtLight: '#383243',
          dirtDark: '#191621',
          speck: '#8a7a63',
        }}
        blade={false}
        topBand={10}
      />

      {/* Trilhos e carrinho */}
      <g>
        {Array.from({ length: 18 }, (_, index) => (
          <rect key={`tie-${index}`} x={index * 28 + 4} y={386} width={22} height={8} fill={index % 2 ? '#5a3d26' : '#4b321f'} />
        ))}
        <rect x={0} y={384} width={512} height={4} fill="#263039" />
        <rect x={0} y={383} width={512} height={2} fill="#99adb8" />
        <rect x={0} y={392} width={512} height={4} fill="#3c4a54" />
        <rect x={0} y={392} width={512} height={1} fill="#788b97" />
        <MineCart />
      </g>

      {/* Pequena poça de lava com borda de obsidiana */}
      <g>
        <path d="M516 402 Q558 392 606 402 Q598 418 560 420 Q526 418 516 402 Z" fill="#160e18" />
        <path d="M526 404 Q560 396 596 404 Q588 414 560 416 Q536 414 526 404 Z" fill="#e65f27" />
        <path d="M538 406 Q560 402 582 406 Q576 411 560 412 Q546 411 538 406 Z" fill="#ffd166" opacity={0.85} className="world-lava" />
        <Glow x={560} y={406} size={96} color="#ff8a3d" opacity={0.28} />
        <g fill="#34223d">
          <rect x={508} y={398} width={14} height={8} />
          <rect x={602} y={400} width={14} height={8} />
          <rect x={520} y={394} width={10} height={5} />
        </g>
      </g>

      <UndergroundCabin />
      {/* Vasos de argila e veio de hellstone junto à lava */}
      <g>
        <rect x={604} y={378} width={16} height={18} fill="#3a231a" />
        <rect x={606} y={380} width={12} height={14} fill="#9a5a3c" />
        <rect x={608} y={376} width={8} height={4} fill="#c47a52" />
        <rect x={622} y={386} width={12} height={10} fill="#8a4f35" />
        <rect x={624} y={384} width={8} height={3} fill="#b96f4a" />
      </g>
      <g>
        <rect x={594} y={394} width={20} height={10} fill="#3a1614" />
        <rect x={597} y={396} width={6} height={5} fill="#b83a22" />
        <rect x={606} y={398} width={5} height={4} fill="#ff8a3d" />
      </g>
      <SceneNpc npc="demolitionist" x={688} baseY={366} scale={1.78} />
      <SceneNpc npc="goblinTinkerer" x={760} baseY={366} scale={1.58} />

      {/* Tochas e cristais */}
      <Torch x={86} y={216} scale={1.2} />
      <Torch x={440} y={248} scale={1.15} />
      <Torch x={894} y={226} scale={1.1} />
      <CrystalSpire
        x={128}
        baseY={390}
        height={54}
        width={20}
        color="#68d4e2"
        colorLight="#e0fbff"
        colorDark="#2f7e96"
        glow="#a5efff"
        seed={1}
      />
      <CrystalSpire
        x={154}
        baseY={396}
        height={34}
        width={14}
        color="#b287e8"
        colorLight="#eddcff"
        colorDark="#5e3b8e"
        glow="#d9bcff"
        seed={2}
      />
      <CrystalSpire
        x={586}
        baseY={398}
        height={44}
        width={18}
        color="#9b7ee0"
        colorLight="#e8dbff"
        colorDark="#4d377d"
        glow="#cfb8ff"
        seed={3}
      />

      {/* Cogumelos brilhantes no primeiro plano */}
      <g className="world-glow-pulse">
        <PixelMushroom x={40} y={382} cap="#3f9cbd" capLight="#9fe9ff" stem="#bfe6ef" size={1.5} />
        <PixelMushroom x={66} y={398} cap="#4a79c9" capLight="#a9ccff" stem="#b7d1e8" size={1.1} />
        <PixelMushroom x={902} y={390} cap="#3f9cbd" capLight="#9fe9ff" stem="#bfe6ef" size={1.35} />
      </g>

      <DriftMotes color="#ffd08a" count={10} yMin={170} yMax={390} seed={10} />
      <DriftMotes color="#9fe8ff" count={7} yMin={210} yMax={390} seed={11} />
    </g>
  );
}
