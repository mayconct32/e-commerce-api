/* eslint-disable react-refresh/only-export-components */
export type ReferenceItemId =
  | 'copperShortsword'
  | 'nightsEdge'
  | 'terraBlade'
  | 'zenith'
  | 'minishark'
  | 'starfury'
  | 'muramasa'
  | 'magicMirror'
  | 'hermesBoots'
  | 'cloudInABottle'
  | 'ankletOfTheWind'
  | 'bandOfRegeneration'
  | 'healingPotion'
  | 'manaPotion'
  | 'lifeCrystal'
  | 'fallenStar'
  | 'goldCoin'
  | 'platinumCoin'
  | 'demoniteOre'
  | 'hellstoneBar'
  | 'suspiciousLookingEye';

export type ReferenceRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface ReferenceItemDefinition {
  id: ReferenceItemId;
  name: string;
  originalName: string;
  kind: string;
  description: string;
  rarity: ReferenceRarity;
}

export const REFERENCE_RARITY_LABEL: Record<ReferenceRarity, string> = {
  common: 'Comum',
  uncommon: 'Incomum',
  rare: 'Raro',
  epic: 'Épico',
  legendary: 'Lendário',
};

export const REFERENCE_ITEMS: ReferenceItemDefinition[] = [
  {
    id: 'copperShortsword',
    name: 'Espada Curta de Cobre',
    originalName: 'Copper Shortsword',
    kind: 'Lâmina curta',
    description:
      'A primeira lâmina de muita gente. Pequena, direta e feita do cobre mais teimoso da clareira.',
    rarity: 'common',
  },
  {
    id: 'nightsEdge',
    name: 'Gume da Noite',
    originalName: "Night's Edge",
    kind: 'Espada larga',
    description:
      'Uma lâmina larga de tom violeta que parece guardar a escuridão entre o fio e o contrafio.',
    rarity: 'epic',
  },
  {
    id: 'terraBlade',
    name: 'Lâmina da Terra',
    originalName: 'Terra Blade',
    kind: 'Espada larga',
    description:
      'Aço verde e dourado com a promessa de cortar o vento antes mesmo de tocar o chão.',
    rarity: 'legendary',
  },
  {
    id: 'zenith',
    name: 'Zênite',
    originalName: 'Zenith',
    kind: 'Espada lendária',
    description:
      'Um encontro de lâminas e cores: cada faceta lembra uma jornada diferente até o topo do inventário.',
    rarity: 'legendary',
  },
  {
    id: 'minishark',
    name: 'Mini Tubarão',
    originalName: 'Minishark',
    kind: 'Arma de repetição',
    description:
      'Um tubarão metálico de bolso com dentes demais e um olho vermelho que nunca pisca.',
    rarity: 'rare',
  },
  {
    id: 'starfury',
    name: 'Fúria Estelar',
    originalName: 'Starfury',
    kind: 'Espada estelar',
    description:
      'A haste azul carrega uma estrela dourada no topo — e a impressão de que o céu inteiro responde ao golpe.',
    rarity: 'rare',
  },
  {
    id: 'muramasa',
    name: 'Muramasa',
    originalName: 'Muramasa',
    kind: 'Katana',
    description:
      'Fio fino, postura elegante e um guarda dourado que parece pequeno demais para tanta história.',
    rarity: 'uncommon',
  },
  {
    id: 'magicMirror',
    name: 'Espelho Mágico',
    originalName: 'Magic Mirror',
    kind: 'Relíquia de viagem',
    description:
      'Vidro azul cercado por uma moldura de prata. Dizem que ele lembra exatamente o caminho de casa.',
    rarity: 'uncommon',
  },
  {
    id: 'hermesBoots',
    name: 'Botas de Hermes',
    originalName: 'Hermes Boots',
    kind: 'Calçado alado',
    description:
      'Botas de couro com pequenas asas brancas nos tornozelos. O vento parece sempre estar a favor.',
    rarity: 'uncommon',
  },
  {
    id: 'cloudInABottle',
    name: 'Nuvem em uma Garrafa',
    originalName: 'Cloud in a Bottle',
    kind: 'Frasco',
    description:
      'Uma nuvem branca presa em vidro azulado. Leve como algodão e teimosa como chuva de verão.',
    rarity: 'uncommon',
  },
  {
    id: 'ankletOfTheWind',
    name: 'Tornozeleira do Vento',
    originalName: 'Anklet of the Wind',
    kind: 'Acessório',
    description:
      'Argolas prateadas com penas turquesa que balançam mesmo quando o ar está parado.',
    rarity: 'rare',
  },
  {
    id: 'bandOfRegeneration',
    name: 'Anel da Regeneração',
    originalName: 'Band of Regeneration',
    kind: 'Acessório',
    description:
      'Um aro dourado com uma gema vermelha que pulsa devagar, como um pequeno coração de luz.',
    rarity: 'rare',
  },
  {
    id: 'healingPotion',
    name: 'Poção de Cura',
    originalName: 'Healing Potion',
    kind: 'Poção',
    description:
      'Líquido vermelho e brilhante em um frasco de vidro. O aroma lembra fogueira e curativo novo.',
    rarity: 'common',
  },
  {
    id: 'manaPotion',
    name: 'Poção de Mana',
    originalName: 'Mana Potion',
    kind: 'Poção',
    description:
      'Um frasco azul-estrela que guarda energia suficiente para acender uma noite inteira.',
    rarity: 'common',
  },
  {
    id: 'lifeCrystal',
    name: 'Cristal de Vida',
    originalName: 'Life Crystal',
    kind: 'Cristal',
    description:
      'Coração de cristal rosado, lapidado em facetas que refletem a luz em tons de rubi.',
    rarity: 'rare',
  },
  {
    id: 'fallenStar',
    name: 'Estrela Caída',
    originalName: 'Fallen Star',
    kind: 'Fragmento noturno',
    description:
      'Uma estrela dourada recolhida no chão depois de riscar o céu. Ainda guarda um resto de brilho.',
    rarity: 'common',
  },
  {
    id: 'goldCoin',
    name: 'Moeda de Ouro',
    originalName: 'Gold Coin',
    kind: 'Moeda',
    description:
      'Moeda dourada com o brilho inconfundível de quem já viu uma boa negociação no balcão.',
    rarity: 'common',
  },
  {
    id: 'platinumCoin',
    name: 'Moeda de Platina',
    originalName: 'Platinum Coin',
    kind: 'Moeda',
    description:
      'Prata quase branca, mais fria ao olhar do que ao toque. Brilha sem precisar de sol.',
    rarity: 'rare',
  },
  {
    id: 'demoniteOre',
    name: 'Minério de Demonita',
    originalName: 'Demonite Ore',
    kind: 'Minério',
    description:
      'Pedra arroxeada com veios azulados. Um pedaço de Corrupção que resolveu virar amostra de bolso.',
    rarity: 'uncommon',
  },
  {
    id: 'hellstoneBar',
    name: 'Barra de Hellstone',
    originalName: 'Hellstone Bar',
    kind: 'Barra',
    description:
      'Lingote incandescente em laranja e vermelho. A crosta escura mal contém o calor de dentro.',
    rarity: 'rare',
  },
  {
    id: 'suspiciousLookingEye',
    name: 'Olho Suspeito',
    originalName: 'Suspicious Looking Eye',
    kind: 'Relíquia noturna',
    description:
      'Um olho arregalado que parece acompanhar quem passa. Melhor guardar antes que ele pisque de volta.',
    rarity: 'epic',
  },
];

const PALETTE: Record<string, string> = {
  o: '#140d0b',
  w: '#f8f3e6',
  W: '#c9c4b6',
  m: '#b7c5cc',
  n: '#7b8b95',
  z: '#46535c',
  c: '#dd8a58',
  C: '#ffc28f',
  b: '#95502f',
  g: '#e8b23a',
  G: '#ffe48a',
  u: '#94651c',
  r: '#d34d3d',
  R: '#ff917c',
  d: '#7f2720',
  p: '#8c55c7',
  P: '#cba2f5',
  q: '#4e2d78',
  e: '#50a450',
  E: '#9fe46d',
  v: '#2b612f',
  s: '#3e8fd6',
  S: '#9fdcff',
  x: '#1f4b7d',
  y: '#66d9df',
  Y: '#ceffff',
  t: '#2a7f86',
  l: '#ff7c30',
  L: '#ffd166',
  f: '#b13a1c',
  h: '#80512c',
  H: '#b57b45',
  i: '#4d2e17',
  a: '#f07ca7',
  A: '#ffc2da',
  k: '#1c0d17',
};

const SPRITES: Record<ReferenceItemId, string[]> = {
  copperShortsword: [
    '................',
    '..........ooo...',
    '.........oCcco..',
    '........oCcco...',
    '.......oCcco....',
    '......oCcco.....',
    '.....oCcco......',
    '....oCcco.......',
    '...oooCcoo......',
    '..oGggGgo.......',
    '..oogGggo.......',
    '...oooHo........',
    '.....oHo........',
    '.....oio........',
    '......o.........',
    '................',
  ],
  nightsEdge: [
    '.......oooo.....',
    '......oPqpo.....',
    '......oPqpo.....',
    '......oPqpo.....',
    '......oPqpo.....',
    '......oPqpo.....',
    '......oPqpo.....',
    '......oPqpo.....',
    '...ooooPqpooo...',
    '...oGgPqqpggo...',
    '....ooPqqpoo....',
    '......orrpo.....',
    '......orro......',
    '......oHo.......',
    '.....ooHo.......',
    '.....ooo........',
  ],
  terraBlade: [
    '.......oooo.....',
    '......oEEeo.....',
    '......oEevo.....',
    '......oEevo.....',
    '......oEevo.....',
    '......oEevo.....',
    '......oEevo.....',
    '......oEevo.....',
    '...ooooEevooo...',
    '...oGgEeeeggo...',
    '....ooeEevoo....',
    '......oevo......',
    '......oHho......',
    '......oHho......',
    '.....oohho......',
    '......ooo.......',
  ],
  zenith: [
    '.......oooo.....',
    '......oPSso.....',
    '......oEgeo.....',
    '......oGgRo.....',
    '......oPpSo.....',
    '......oEGgo.....',
    '......oPpso.....',
    '......oGgeo.....',
    '...ooooGggooo...',
    '...ogGggggggo...',
    '....ooGgggoo....',
    '......oHgo......',
    '......ohHo......',
    '......oHho......',
    '.....oohho......',
    '......ooo.......',
  ],
  minishark: [
    '................',
    '..........ooo...',
    '.........omMmo..',
    '...ooo..omMMMo..',
    '..omMmooomMrMo..',
    '..omMMmmmmmmmMo.',
    '..omMMmmmmmmmMo.',
    '..ozmmoomwwwmmo.',
    '..ozmmmomwwwmmo.',
    '...ozzzommmmo...',
    '....oooooooo....',
    '....oHHi........',
    '.....oo.........',
    '................',
    '................',
    '................',
  ],
  starfury: [
    '.......oo.......',
    '......oGGo......',
    '....ooGGGGoo....',
    '...oGggggggGo...',
    '....ooSSSSoo....',
    '......oSSo......',
    '......oSso......',
    '......oSso......',
    '......oSso......',
    '...oooogggooo...',
    '...ogGggggggo...',
    '....ooossooo....',
    '......oHho......',
    '......oHho......',
    '.....oohho......',
    '......ooo.......',
  ],
  muramasa: [
    '............ooo.',
    '...........oSSo.',
    '..........oSso..',
    '.........oSso...',
    '........oSso....',
    '.......oSso.....',
    '......oSso......',
    '.....oSso.......',
    '....oSso........',
    '...oooGgoo......',
    '...ogGggo.......',
    '....oHo.........',
    '....oHo.........',
    '....oio.........',
    '.....o..........',
    '................',
  ],
  magicMirror: [
    '.....oooooo.....',
    '...oomMMMMmoo...',
    '..omMSSSSSSMmo..',
    '..oMSYSSSSSSMo..',
    '..oMSYSSSSSSMo..',
    '..oMSSSSSSSSMo..',
    '..oMSSSSxSSSMo..',
    '..omMSSSxSSMmo..',
    '...omMMMMMMmo...',
    '....omMMMMmo....',
    '.....omMMmo.....',
    '.....omMmo......',
    '......ommo......',
    '......oMMo......',
    '.......oo.......',
    '................',
  ],
  hermesBoots: [
    '................',
    '....oo..........',
    '...owWo.........',
    '..owWWo.........',
    '..ooWwo...oo....',
    '...oWwo..omWo...',
    '...oWwooMwwwMo..',
    '...oWwwMwwwMo...',
    '...oWwwwMwo.....',
    '..ooWwwwwo......',
    '..oGgggggo......',
    '..oggggggo......',
    '..oooooooo......',
    '................',
    '................',
    '................',
  ],
  cloudInABottle: [
    '......oGo.......',
    '......oio.......',
    '.....oMMMo......',
    '.....oSSSo......',
    '....oMSSSMo.....',
    '...oMSmSSSMo....',
    '...oMwwwwwwMo...',
    '...oMwwWWwwMo...',
    '...oMwwwwwwMo...',
    '...oMSwwwwSMo...',
    '...oMSSSSSSMo...',
    '....oMSSSMo.....',
    '.....ooooo......',
    '................',
    '................',
    '................',
  ],
  ankletOfTheWind: [
    '................',
    '.....oooooo.....',
    '...ooYYYYYYoo...',
    '..oYYtttttYYYo..',
    '..oYt.....tYYo..',
    '..oYt......tYo..',
    '..oYYt....tYYo..',
    '...oYYtttYYYo...',
    '....ooYYYYoo....',
    '......oYYo......',
    '.....oYYo.......',
    '....oYYo........',
    '....oYo.........',
    '.....o..........',
    '................',
    '................',
  ],
  bandOfRegeneration: [
    '................',
    '.....oooooo.....',
    '....oGggggGo....',
    '...oGgoooogGo...',
    '...oGoRRRRoGo...',
    '..oGgoRrrrroGGo.',
    '..oGgoRrRrroGGo.',
    '..oGgoRrrrroGGo.',
    '...oGoRRRRoGo...',
    '...oGgoooogGo...',
    '....oGggggGo....',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
  ],
  healingPotion: [
    '......oooo......',
    '.....oWWWWo.....',
    '.....oWooWo.....',
    '......oooo......',
    '.....oyxxyo.....',
    '....oyxxxxyo....',
    '...oyrrrrryo....',
    '..oyRRrrrrrryo..',
    '..oyrRrrRrrryo..',
    '..oyrrRrrRrryo..',
    '..oyRrrrrrrRyo..',
    '...oyrrrrrryo...',
    '....oyxxxxyo....',
    '.....oyyyyo.....',
    '......oooo......',
    '................',
  ],
  manaPotion: [
    '......oooo......',
    '.....oWWWWo.....',
    '.....oWooWo.....',
    '......oooo......',
    '.....oyxxyo.....',
    '....oyxxxxyo....',
    '...oysssssyo....',
    '..oySSssssssyo..',
    '..oysSssSsssyo..',
    '..oyssSssSssyo..',
    '..oySssssssSyo..',
    '...oyssssssyo...',
    '....oyxxxxyo....',
    '.....oyyyyo.....',
    '......oooo......',
    '................',
  ],
  lifeCrystal: [
    '................',
    '...ooo....ooo...',
    '..oRRRo..oRRRo..',
    '.oRRRRRooRRRRRo.',
    '.oRRrRRRRRRrRRo.',
    '.oRrRRRRRRRRrRo.',
    '..oRRrRRRRrRRo..',
    '..oRRRRrrRRRRo..',
    '...oRRRRRRRRo...',
    '....oRRrrRRo....',
    '.....oRRRRo.....',
    '......oRRo......',
    '.......oo.......',
    '................',
    '................',
    '................',
  ],
  fallenStar: [
    '.......oo.......',
    '......oGGo......',
    '......oGGo......',
    '..ooooGGGGoooo..',
    '.oGGGGGGGGGGGGo.',
    '..oGGGgggggGGo..',
    '...oGGgggggGo...',
    '....oGggggGo....',
    '...oGGgggggGo...',
    '..oGGGoggogGGo..',
    '.oGGo..oo..oGGo.',
    '..oo........oo..',
    '................',
    '................',
    '................',
    '................',
  ],
  goldCoin: [
    '................',
    '.....oooooo.....',
    '....oGGGGGGo....',
    '...oGgGGGGggo...',
    '...oGgggggggo...',
    '..oGgggggggggo..',
    '..oGggguuggggo..',
    '..oGgguGuggggo..',
    '..oGggguuggggo..',
    '..oGgggggggggo..',
    '...oGgggggggo...',
    '...oGgggggggo...',
    '....oGGGGGGo....',
    '.....oooooo.....',
    '................',
    '................',
  ],
  platinumCoin: [
    '................',
    '.....oooooo.....',
    '....oMMMMMMo....',
    '...oMmMMMMmmo...',
    '...oMmmmmmmmo...',
    '..oMmmmmmmmmmo..',
    '..oMmmmzzmmmMo..',
    '..oMmmzMMzmmmMo.',
    '..oMmmmzzmmmMo..',
    '..oMmmmmmmmmmo..',
    '...oMmmmmmmmo...',
    '...oMmmmmmmmo...',
    '....oMMMMMMo....',
    '.....oooooo.....',
    '................',
    '................',
  ],
  demoniteOre: [
    '................',
    '......oooo......',
    '....ooPqqqoo....',
    '...oPqqqqqqqo...',
    '..oPqqSqqqqqo...',
    '..oqqqqqqPqqqo..',
    '.oqqqPqqqPqqqo..',
    '.oqqqqqqqqqqqqo.',
    '.oqPqqqqqqqqqqo.',
    '..oqqqqPqqqqqo..',
    '..oqqqqqqqqqo...',
    '...oqqqPqqqo....',
    '....ooqqqoo.....',
    '......ooo.......',
    '................',
    '................',
  ],
  hellstoneBar: [
    '................',
    '................',
    '....oooooooo....',
    '...oLllllllfo...',
    '..oLlLllllfffo..',
    '..oLLLLlllfffo..',
    '.oLlllLllfffffo.',
    '.oLllllllfffffo.',
    '.oLLLLLLLLLLLfo.',
    '.offffffffffffo.',
    '..ooffffffffffo.',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
  ],
  suspiciousLookingEye: [
    '................',
    '.....oooooo.....',
    '...ooWWWWWWoo...',
    '..oWWWrrWWWWWo..',
    '.oWWrWWWWWrWWWo.',
    '.oWWWWsssWWWWWo.',
    '.oWWssSYYSssWWo.',
    '.oWWWsSxxSsWWWo.',
    '.oWWssSYYSssWWo.',
    '.oWWWWsssWWWWWo.',
    '.oWWrWWWWWrWWWo.',
    '..oWWWrrWWWWWo..',
    '...ooWWWWWWoo...',
    '.....oooooo.....',
    '................',
    '................',
  ],
};

function spritePaths(rows: string[]): Array<{ color: string; d: string }> {
  const byColor = new Map<string, string>();
  rows.forEach((row, y) => {
    let x = 0;
    while (x < 16) {
      const key = row[x];
      if (!key || key === '.') {
        x += 1;
        continue;
      }
      const color = PALETTE[key] ?? '#ff00ff';
      const start = x;
      while (x < 16 && row[x] === key) x += 1;
      byColor.set(color, `${byColor.get(color) ?? ''}M${start} ${y}h${x - start}v1h-${x - start}z`);
    }
  });
  return Array.from(byColor, ([color, d]) => ({ color, d }));
}

const PATH_CACHE = new Map<ReferenceItemId, Array<{ color: string; d: string }>>();

function getPaths(id: ReferenceItemId) {
  let paths = PATH_CACHE.get(id);
  if (!paths) {
    paths = spritePaths(SPRITES[id]);
    PATH_CACHE.set(id, paths);
  }
  return paths;
}

export function ReferenceItemSprite({
  id,
  className,
}: {
  id: ReferenceItemId;
  className?: string;
}) {
  const paths = getPaths(id);
  return (
    <span
      className={`reference-art reference-art--${id}${className ? ` ${className}` : ''}`}
      data-reference={id}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 16 16"
        width="16"
        height="16"
        shapeRendering="crispEdges"
        focusable="false"
      >
        {paths.map((path) => (
          <path key={path.color} d={path.d} fill={path.color} />
        ))}
      </svg>
    </span>
  );
}

// Exportado apenas para validação de integridade em testes.
export const REFERENCE_SPRITE_IDS = Object.keys(SPRITES) as ReferenceItemId[];
