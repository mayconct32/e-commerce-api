const STARS: Array<[number, number, number]> = [
  [36, 18, 2],
  [82, 12, 2],
  [124, 28, 3],
  [166, 14, 2],
  [214, 26, 2],
  [252, 10, 3],
  [298, 22, 2],
  [346, 14, 2],
  [382, 34, 3],
  [438, 16, 2],
  [474, 28, 2],
  [592, 12, 3],
  [620, 38, 2],
  [608, 76, 2],
  [286, 58, 2],
  [140, 64, 2],
];

const CLOUDS: Array<[number, number, number, number]> = [
  [62, 86, 64, 8],
  [84, 78, 34, 8],
  [316, 74, 76, 8],
  [342, 66, 42, 8],
  [430, 112, 58, 6],
  [452, 106, 30, 6],
  [250, 108, 44, 6],
];

const GRASS_TUFTS: Array<[number, number, number]> = [
  [6, 246, 3],
  [18, 248, 2],
  [34, 244, 3],
  [52, 247, 2],
  [76, 245, 3],
  [94, 249, 2],
  [118, 244, 3],
  [142, 248, 2],
  [166, 245, 3],
  [190, 247, 2],
  [214, 244, 3],
  [238, 248, 2],
  [262, 246, 3],
  [288, 249, 2],
  [312, 245, 3],
  [336, 247, 2],
  [358, 244, 3],
  [378, 248, 2],
  [570, 245, 3],
  [588, 248, 2],
  [608, 244, 3],
  [628, 247, 2],
];

const GROUND_STONES: Array<[number, number, number, number]> = [
  [36, 286, 22, 10],
  [72, 300, 12, 6],
  [150, 292, 18, 8],
  [214, 312, 24, 8],
  [286, 288, 14, 6],
  [338, 300, 26, 10],
  [606, 290, 20, 8],
  [612, 318, 14, 6],
  [46, 330, 16, 6],
];

const SOIL_SPECKS: Array<[number, number, number]> = [
  [18, 278, 6],
  [104, 286, 4],
  [184, 280, 5],
  [252, 302, 4],
  [310, 326, 6],
  [370, 284, 4],
  [578, 306, 5],
  [626, 336, 4],
  [76, 344, 8],
  [198, 340, 5],
];

export function HeroScene() {
  return (
    <div className="hero__scene" aria-hidden="true">
      <svg
        viewBox="0 0 960 360"
        preserveAspectRatio="xMaxYMax slice"
        shapeRendering="crispEdges"
        focusable="false"
      >
        {/* Céu em faixas de crepúsculo (largura estendida para telas panorâmicas) */}
        <rect width="960" height="360" fill="#143244" />
        <rect y="38" width="960" height="30" fill="#1a3f50" />
        <rect y="68" width="960" height="26" fill="#245463" />
        <rect y="94" width="960" height="20" fill="#3b7076" />
        <rect y="114" width="960" height="16" fill="#6b9388" />
        <rect y="130" width="960" height="12" fill="#b79d75" />
        <rect y="142" width="960" height="10" fill="#d2ae78" />

        {/* Base do terreno em toda a largura; a cena detalhada ocupa o lado direito. */}
        <rect y="166" width="960" height="194" fill="#173823" />
        <rect y="190" width="960" height="68" fill="#1c4127" />
        <rect y="242" width="960" height="10" fill="#2f4f25" />
        <rect y="250" width="960" height="12" fill="#3c672b" />
        <rect y="262" width="960" height="22" fill="#4b3420" />
        <rect y="284" width="960" height="26" fill="#3d2a1a" />
        <rect y="310" width="960" height="50" fill="#2f2115" />

        <g transform="translate(320 0)">
        {STARS.map(([x, y, size]) => (
          <rect key={`star-${x}-${y}`} x={x} y={y} width={size} height={size} fill="#d7e9df" opacity="0.65" />
        ))}

        <g fill="#f5e8bd">
          <rect x="518" y="32" width="24" height="4" />
          <rect x="512" y="36" width="36" height="4" />
          <rect x="508" y="40" width="44" height="16" />
          <rect x="512" y="56" width="36" height="4" />
          <rect x="518" y="60" width="24" height="4" />
        </g>
        <g fill="#d8c698">
          <rect x="524" y="42" width="8" height="6" />
          <rect x="538" y="50" width="8" height="6" />
          <rect x="516" y="52" width="4" height="4" />
          <rect x="530" y="56" width="4" height="4" />
        </g>

        {CLOUDS.map(([x, y, width, height]) => (
          <rect key={`cloud-${x}-${y}`} x={x} y={y} width={width} height={height} fill="#3c6b76" opacity="0.5" />
        ))}

        {/* Cordilheira distante */}
        <g fill="#17373f">
          <path d="M0 158 V146 H28 V138 H52 V126 H76 V116 H100 V130 H124 V142 H158 V150 H196 V158 Z" />
          <path d="M286 158 V144 H312 V132 H336 V120 H360 V134 H384 V146 H420 V158 Z" />
          <path d="M452 158 V146 H476 V136 H498 V124 H522 V136 H544 V146 H584 V158 Z" />
        </g>
        <g fill="#8fa89c" opacity="0.55">
          <rect x="72" y="118" width="12" height="4" />
          <rect x="78" y="122" width="6" height="4" />
          <rect x="356" y="122" width="12" height="4" />
          <rect x="360" y="126" width="6" height="4" />
          <rect x="492" y="126" width="12" height="4" />
        </g>
        <g fill="#21484d">
          <path d="M96 166 V156 H122 V148 H146 V138 H170 V148 H192 V156 H232 V166 Z" />
          <path d="M380 166 V154 H406 V144 H432 V156 H468 V166 Z" />
          <path d="M540 166 V154 H566 V146 H590 V154 H620 V166 H640 V166 Z" />
        </g>

        {/* Linha de árvores no horizonte */}
        <g fill="#123028">
          <rect x="0" y="152" width="26" height="16" />
          <rect x="6" y="144" width="12" height="10" />
          <rect x="32" y="156" width="22" height="12" />
          <rect x="38" y="148" width="10" height="10" />
          <rect x="64" y="154" width="18" height="14" />
          <rect x="70" y="146" width="8" height="10" />
          <rect x="116" y="154" width="26" height="14" />
          <rect x="124" y="146" width="12" height="10" />
          <rect x="150" y="158" width="18" height="10" />
          <rect x="374" y="156" width="24" height="12" />
          <rect x="382" y="148" width="10" height="10" />
          <rect x="406" y="154" width="18" height="14" />
          <rect x="412" y="146" width="8" height="10" />
          <rect x="440" y="158" width="22" height="10" />
          <rect x="606" y="156" width="20" height="12" />
          <rect x="614" y="148" width="10" height="10" />
        </g>

        {/* Chão da floresta */}
        <rect y="166" width="640" height="194" fill="#173823" />
        <rect y="190" width="640" height="68" fill="#1c4127" />
        <rect y="242" width="640" height="10" fill="#2f4f25" />
        <rect y="250" width="640" height="12" fill="#3c672b" />
        <rect y="262" width="640" height="22" fill="#4b3420" />
        <rect y="284" width="640" height="26" fill="#3d2a1a" />
        <rect y="310" width="640" height="50" fill="#2f2115" />

        {SOIL_SPECKS.map(([x, y, size]) => (
          <rect key={`speck-${x}-${y}`} x={x} y={y} width={size} height={size} fill="#261a10" opacity="0.65" />
        ))}
        {GROUND_STONES.map(([x, y, width, height]) => (
          <g key={`stone-${x}-${y}`}>
            <rect x={x} y={y + height} width={width} height="3" fill="#21160d" opacity="0.6" />
            <rect x={x} y={y} width={width} height={height} fill="#686a5c" />
            <rect x={x + 3} y={y + 2} width={width - 6} height="3" fill="#8b8d7b" />
            <rect x={x + width - 6} y={y + height - 3} width="6" height="3" fill="#4d4f45" />
          </g>
        ))}

        {GRASS_TUFTS.map(([x, y, count]) => (
          <g key={`grass-${x}-${y}`}>
            <rect x={x} y={y} width="3" height="7" fill="#5d8f36" />
            <rect x={x + 3} y={y + 3} width="3" height="5" fill="#7bad45" />
            {count > 2 && <rect x={x - 3} y={y + 4} width="3" height="4" fill="#44702e" />}
          </g>
        ))}

        {/* Cogumelos e arbustos baixos */}
        <g>
          <rect x="300" y="242" width="2" height="8" fill="#e6d8b8" />
          <rect x="295" y="238" width="12" height="4" fill="#c8553d" />
          <rect x="298" y="236" width="6" height="2" fill="#e77a61" />
          <rect x="324" y="248" width="2" height="6" fill="#e6d8b8" />
          <rect x="321" y="245" width="8" height="3" fill="#c8553d" />
          <rect x="600" y="246" width="2" height="8" fill="#e6d8b8" />
          <rect x="595" y="242" width="12" height="4" fill="#c8553d" />
        </g>
        <g fill="#204a2b">
          <rect x="2" y="224" width="54" height="26" />
          <rect x="14" y="214" width="32" height="12" />
          <rect x="24" y="206" width="14" height="10" />
          <rect x="590" y="228" width="50" height="22" />
          <rect x="602" y="218" width="28" height="12" />
          <rect x="610" y="210" width="12" height="10" />
        </g>
        <g fill="#2c5e33">
          <rect x="10" y="218" width="18" height="6" />
          <rect x="28" y="210" width="10" height="4" />
          <rect x="598" y="222" width="18" height="5" />
          <rect x="612" y="214" width="8" height="4" />
        </g>

        {/* Árvore grande à direita */}
        <g>
          <rect x="570" y="166" width="26" height="104" fill="#3b2818" />
          <rect x="576" y="166" width="6" height="104" fill="#5e3f24" />
          <rect x="586" y="170" width="4" height="96" fill="#2c1d11" />
          <rect x="560" y="258" width="14" height="10" fill="#3b2818" />
          <rect x="594" y="258" width="16" height="10" fill="#3b2818" />
          <rect x="486" y="100" width="142" height="22" fill="#143620" />
          <rect x="462" y="114" width="178" height="28" fill="#194326" />
          <rect x="482" y="138" width="150" height="24" fill="#143620" />
          <rect x="508" y="82" width="104" height="22" fill="#1c4a29" />
          <rect x="528" y="68" width="68" height="22" fill="#23572f" />
          <rect x="544" y="102" width="48" height="12" fill="#2e6935" />
          <rect x="500" y="122" width="40" height="10" fill="#2b6332" />
          <rect x="590" y="132" width="42" height="10" fill="#2b6332" />
          <rect x="566" y="78" width="28" height="8" fill="#3d7c3d" />
          <rect x="536" y="146" width="34" height="8" fill="#255a2e" />
          <rect x="614" y="160" width="22" height="12" fill="#143620" />
        </g>

        {/* Barraca do mercador */}
        <g>
          <rect x="394" y="264" width="172" height="10" fill="#10160f" opacity="0.55" />
          {/* interior e fundo */}
          <rect x="410" y="174" width="130" height="84" fill="#1b2117" />
          <rect x="416" y="184" width="118" height="8" fill="#2a2418" />
          <rect x="424" y="192" width="40" height="20" fill="#2c2a1c" />
          <rect x="472" y="192" width="54" height="20" fill="#2c2a1c" />
          {/* prateleiras e frascos */}
          <rect x="428" y="204" width="8" height="8" fill="#4fb0c6" />
          <rect x="430" y="200" width="4" height="4" fill="#c9935b" />
          <rect x="442" y="206" width="6" height="6" fill="#c8553d" />
          <rect x="482" y="198" width="12" height="14" fill="#5a3a1e" />
          <rect x="484" y="200" width="8" height="4" fill="#c9935b" />
          <rect x="502" y="200" width="10" height="12" fill="#6f4a25" />
          <rect x="516" y="202" width="6" height="10" fill="#8fbe4f" />

          {/* postes */}
          <rect x="400" y="166" width="10" height="98" fill="#1a120b" />
          <rect x="402" y="168" width="6" height="94" fill="#5c3a1e" />
          <rect x="404" y="168" width="2" height="94" fill="#80552d" />
          <rect x="536" y="166" width="10" height="98" fill="#1a120b" />
          <rect x="538" y="168" width="6" height="94" fill="#5c3a1e" />
          <rect x="540" y="168" width="2" height="94" fill="#80552d" />

          {/* toldo listrado */}
          <rect x="398" y="136" width="156" height="28" fill="#1a120b" />
          <rect x="406" y="133" width="140" height="5" fill="#1a120b" />
          <rect x="410" y="134" width="132" height="3" fill="#8b5a2f" />
          {Array.from({ length: 8 }, (_, index) => {
            const color = index % 2 === 0 ? '#2f5e3a' : '#d9c899';
            const stripeX = 400 + index * 19;
            return (
              <g key={`stripe-${index}`}>
                <rect x={stripeX} y={140} width="19" height="10" fill={color} />
                <rect x={stripeX} y={150} width="19" height="10" fill={color} />
                <rect x={stripeX + 3} y={160} width="13" height="7" fill={color} />
              </g>
            );
          })}
          <rect x="400" y="148" width="152" height="2" fill="#1a120b" opacity="0.3" />
          <rect x="400" y="158" width="152" height="2" fill="#1a120b" opacity="0.35" />
          <g fill="#1a120b" opacity="0.25">
            <rect x="400" y="140" width="152" height="2" />
            <rect x="419" y="140" width="2" height="20" />
            <rect x="457" y="140" width="2" height="20" />
            <rect x="495" y="140" width="2" height="20" />
            <rect x="533" y="140" width="2" height="20" />
          </g>

          {/* placa pendurada */}
          <rect x="464" y="166" width="2" height="8" fill="#1a120b" />
          <rect x="490" y="166" width="2" height="8" fill="#1a120b" />
          <rect x="456" y="172" width="44" height="18" fill="#1a120b" />
          <rect x="458" y="174" width="40" height="14" fill="#7a512c" />
          <rect x="458" y="174" width="40" height="2" fill="#a06a3a" />
          <rect x="472" y="177" width="10" height="8" fill="#e8b23a" />
          <rect x="475" y="179" width="4" height="4" fill="#8f6118" />
          <rect x="480" y="178" width="8" height="2" fill="#ffe08a" />

          {/* balcão */}
          <rect x="394" y="222" width="162" height="10" fill="#1a120b" />
          <rect x="392" y="216" width="164" height="9" fill="#8b5a2f" />
          <rect x="392" y="216" width="164" height="2" fill="#b57c47" />
          <rect x="398" y="226" width="150" height="34" fill="#5a3a1e" />
          <rect x="398" y="226" width="150" height="3" fill="#3a2412" />
          <rect x="398" y="256" width="150" height="4" fill="#2e1d10" />
          <g fill="#3e2816">
            <rect x="424" y="229" width="2" height="27" />
            <rect x="458" y="229" width="2" height="27" />
            <rect x="494" y="229" width="2" height="27" />
            <rect x="528" y="229" width="2" height="27" />
          </g>
          <rect x="470" y="236" width="10" height="10" fill="#e8b23a" />
          <rect x="473" y="239" width="4" height="4" fill="#8f6118" />
          <rect x="474" y="237" width="2" height="2" fill="#ffe08a" />

          {/* baú sobre o balcão */}
          <rect x="436" y="190" width="40" height="26" fill="#15100a" />
          <rect x="438" y="198" width="36" height="16" fill="#6b4424" />
          <rect x="438" y="192" width="36" height="7" fill="#8b5a2f" />
          <rect x="438" y="192" width="36" height="2" fill="#b57c47" />
          <rect x="442" y="192" width="4" height="22" fill="#e8b23a" />
          <rect x="466" y="192" width="4" height="22" fill="#e8b23a" />
          <rect x="438" y="203" width="36" height="3" fill="#d6a035" />
          <rect x="452" y="203" width="8" height="8" fill="#ffe08a" />
          <rect x="454" y="206" width="4" height="3" fill="#6f4a16" />

          {/* frascos e pergaminhos no balcão */}
          <g>
            <rect x="492" y="202" width="10" height="14" fill="#1a120b" />
            <rect x="494" y="206" width="6" height="8" fill="#4fb0c6" />
            <rect x="495" y="208" width="4" height="4" fill="#8fd0e6" />
            <rect x="495" y="198" width="4" height="4" fill="#c9935b" />
            <rect x="510" y="204" width="12" height="12" fill="#1a120b" />
            <rect x="512" y="206" width="8" height="8" fill="#c8553d" />
            <rect x="514" y="208" width="4" height="3" fill="#f2937b" />
            <rect x="512" y="200" width="8" height="4" fill="#e8b23a" />
          </g>

          {/* lanterna pendurada */}
          <rect x="404" y="170" width="2" height="8" fill="#1a120b" />
          <rect x="398" y="178" width="14" height="18" fill="#1a120b" />
          <rect x="400" y="178" width="10" height="3" fill="#9a6a19" />
          <rect x="400" y="181" width="10" height="11" fill="#ffd45e" className="hero-lantern" />
          <rect x="403" y="183" width="4" height="7" fill="#fff3c4" />
          <rect x="400" y="192" width="10" height="2" fill="#9a6a19" />
          <rect x="386" y="166" width="38" height="42" fill="#ffd45e" opacity="0.07" className="hero-lantern-glow" />

          {/* barril e caixote ao lado */}
          <g>
            <rect x="370" y="234" width="24" height="34" fill="#1a120b" />
            <rect x="372" y="236" width="20" height="30" fill="#6b4424" />
            <rect x="372" y="240" width="20" height="3" fill="#2e1e10" />
            <rect x="372" y="258" width="20" height="3" fill="#2e1e10" />
            <rect x="376" y="236" width="3" height="30" fill="#8b5a2f" />
            <rect x="384" y="236" width="3" height="30" fill="#4f321b" />
            <rect x="372" y="244" width="20" height="6" fill="#e8b23a" opacity="0.2" />
            <rect x="556" y="242" width="28" height="24" fill="#1a120b" />
            <rect x="558" y="244" width="24" height="20" fill="#7a512c" />
            <rect x="558" y="252" width="24" height="2" fill="#4f321b" />
            <rect x="568" y="244" width="2" height="20" fill="#4f321b" />
          </g>
        </g>

        {/* Vaga-lumes */}
        <g className="hero-fireflies">
          <rect x="330" y="204" width="4" height="4" fill="#ffe08a" className="hero-firefly" />
          <rect x="366" y="188" width="3" height="3" fill="#ffe9a8" className="hero-firefly hero-firefly--b" />
          <rect x="584" y="228" width="4" height="4" fill="#ffe08a" className="hero-firefly hero-firefly--c" />
          <rect x="614" y="200" width="3" height="3" fill="#ffe9a8" className="hero-firefly hero-firefly--b" />
          <rect x="342" y="236" width="3" height="3" fill="#ffe08a" className="hero-firefly hero-firefly--c" />
          <rect x="566" y="190" width="3" height="3" fill="#ffe9a8" className="hero-firefly" />
        </g>
        </g>
      </svg>
    </div>
  );
}
