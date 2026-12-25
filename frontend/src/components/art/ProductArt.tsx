const PALETTE: Record<string, string> = {
  o: '#1b120b',
  k: '#0b0806',
  S: '#d9d2bc',
  s: '#9d9b87',
  q: '#5d6055',
  m: '#b9c8ce',
  n: '#7c8e96',
  z: '#46535a',
  g: '#e8b23a',
  G: '#ffe08a',
  b: '#8f6118',
  w: '#c9935b',
  W: '#8b5a2f',
  t: '#5c3a1e',
  r: '#c8553d',
  R: '#f2937b',
  d: '#8a3d25',
  e: '#2f5726',
  E: '#5b9138',
  L: '#a8d86f',
  c: '#3b7a95',
  C: '#8fd0e6',
  B: '#1d4759',
  p: '#e3a65e',
  u: '#f0e2c4',
  x: '#143540',
};

type SpriteName =
  | 'sword'
  | 'shield'
  | 'potion'
  | 'chest'
  | 'pickaxe'
  | 'gem'
  | 'bow'
  | 'helmet'
  | 'staff'
  | 'book'
  | 'boots'
  | 'produce'
  | 'ring';

const SPRITES: Record<SpriteName, string[]> = {
  sword: [
    '.......oo.......',
    '......olmo......',
    '......olmo......',
    '......olmo......',
    '......olmo......',
    '......olmo......',
    '......olmo......',
    '......olmo......',
    '......olmo......',
    '......olmo......',
    '...oGggggggGo...',
    '....ooWggWoo....',
    '......oWwo......',
    '......oWwo......',
    '......oWwo......',
    '......oGGo......',
  ],
  shield: [
    '................',
    '..oooooooooooo..',
    '.oSSSSSSSSSSSSo.',
    '.oSSssssssssSSo.',
    '.oSSsccccccsSSo.',
    '.oSSscBccBcsSSo.',
    '.oSSscBggBcsSSo.',
    '.oSSscBgGBcsSSo.',
    '.oSSscBggBcsSSo.',
    '.oSSsccccccsSSo.',
    '.oSSSSSSSSSSSSo.',
    '..oSSSSSSSSSSo..',
    '...oSSSSSSSSo...',
    '....oSSSSSSo....',
    '.....oooooo.....',
    '................',
  ],
  potion: [
    '................',
    '......oooo......',
    '.....oWWWWo.....',
    '.....oWooWo.....',
    '......oooo......',
    '.....oCxxCo.....',
    '....oCxxxxCo....',
    '...oCxRRRRxCo...',
    '..oCRRrrrrRRCo..',
    '..oCRrrrrrrRCo..',
    '..oCRrrrRrrRCo..',
    '..oCRRrrrrrrCo..',
    '...oCxRRRRxCo...',
    '....oCxxxxCo....',
    '.....oCCCCo.....',
    '......oooo......',
  ],
  chest: [
    '................',
    '....oooooooo....',
    '...oWWWWWWWWo...',
    '..oWwwwwwwwwWo..',
    '..oWggggggggWo..',
    '..oooooooooooo..',
    '.oWgggWWWWgggWo.',
    '.oWggWgoogWggWo.',
    '.oWggWgoogWggWo.',
    '.oWggWgGGgWggWo.',
    '.oWggWgoogWggWo.',
    '.oWgggWWWWgggWo.',
    '.oWWWWWWWWWWWWo.',
    '..oooooooooooo..',
    '................',
    '................',
  ],
  pickaxe: [
    '................',
    '.....oooooooo...',
    '....oSSSSSSSSo..',
    '...oSsoooooosSo.',
    '..oSSo......oSo.',
    '..oo....oo...oo.',
    '.......oWwo.....',
    '......oWwo......',
    '.....oWwo.......',
    '....oWwo........',
    '...oWwo.........',
    '..oWwo..........',
    '.oWwo...........',
    '.oWo............',
    '..o.............',
    '................',
  ],
  gem: [
    '................',
    '......oooo......',
    '.....oCCCCo.....',
    '....oCTTTTCo....',
    '...oCTTCCTTCo...',
    '..oCTTCooCTTCo..',
    '..oCTTCooCTTCo..',
    '.oCTTCooooCTTCo.',
    '.oCTTCooooCTTCo.',
    '.oCTTCooooCTTCo.',
    '..oCTTCooCTTCo..',
    '...oCTTCCTTCo...',
    '....oCTTCCo.....',
    '.....oCCCo......',
    '......ooo.......',
    '................',
  ],
  bow: [
    '................',
    '......oooo......',
    '....ooWggWoo....',
    '...oWgo..ogWo...',
    '..oWgo....ogWo..',
    '..oWo..o...oWo..',
    '.oWgo.oWo..oWgo.',
    '.oWo..oWwo..oWo.',
    '.oWo..oWwo..oWo.',
    '.oWgo.oWo..oWgo.',
    '..oWo..o...oWo..',
    '..oWgo....ogWo..',
    '...oWgo..ogWo...',
    '....ooWggWoo....',
    '......oooo......',
    '................',
  ],
  helmet: [
    '................',
    '....oooooooo....',
    '...oSSSSSSSSo...',
    '..oSSmmmmmmSSo..',
    '.oSSmTTTTTTmSSo.',
    '.oSSmTssssTmSSo.',
    '.oSSmTsoosTsmSo.',
    '.oSSmTsoosTsmSo.',
    '.oSSmTsoosTsmSo.',
    '.oSSmTsoosTsmSo.',
    '.oSSmTssssTsmSo.',
    '.oSSmTTTTTTmSSo.',
    '.oSSmmmmmmmmSSo.',
    '..oSSSSSSSSSSo..',
    '...oooooooooo...',
    '................',
  ],
  staff: [
    '......oooo......',
    '.....oCTTCo.....',
    '....oCTTTTCo....',
    '....oCTGGTCo....',
    '....oCTGGTCo....',
    '....oCTTTTCo....',
    '.....oCCCCo.....',
    '......oWwo......',
    '......oWwo......',
    '.....oWwo.......',
    '.....oWwo.......',
    '....oWwo........',
    '....oWwo........',
    '...oWwo.........',
    '...oWo..........',
    '....o...........',
  ],
  book: [
    '................',
    '..oooooooooooo..',
    '.oWWWWWWWWWWWWo.',
    '.oWggggggggggWo.',
    '.oWgSSSSSSSSgWo.',
    '.oWgSssssssSgWo.',
    '.oWgSSSSSSSSgWo.',
    '.oWgSssssssSgWo.',
    '.oWgSSSSSSSSgWo.',
    '.oWggggggggggWo.',
    '.oWwwwwwwwwwwWo.',
    '.oWWWWWWWWWWWWo.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
  ],
  boots: [
    '................',
    '..oooooo........',
    '.oWwwWWo........',
    '.oWwwWWo........',
    '.oWwwWWo........',
    '..oWwwWooooo....',
    '..oWwwwwwwwWo...',
    '..oWwwwwwwWWWo..',
    '...ooooowwwWWo..',
    '........owwWWo..',
    '.........owWWo..',
    '.........oWWWo..',
    '..........oooo..',
    '................',
    '................',
    '................',
  ],
  produce: [
    '................',
    '..........oo....',
    '.........oEo....',
    '........oEEo....',
    '.......ooEoo....',
    '.....oododoo....',
    '...ooddddddoo...',
    '..oddddddddddo..',
    '.oddpppdddddddo.',
    '.odpppddddddWdo.',
    '.odppdddddddWdo.',
    '..oddddddddddo..',
    '...ooddddddoo...',
    '.....oooooo.....',
    '................',
    '................',
  ],
  ring: [
    '................',
    '......oooo......',
    '.....oCCCCo.....',
    '....oCTTTTCo....',
    '.....oCCCCo.....',
    '....ooGggGoo....',
    '...oGgooogGo....',
    '..oGgo...ogGo...',
    '..oGgo...ogGo...',
    '..oGgo...ogGo...',
    '..oGgo...ogGo...',
    '...oGgo.ogGo....',
    '....oGgggGo.....',
    '.....oGGGo......',
    '......ooo.......',
    '................',
  ],
};

const KEYWORD_RULES: Array<[RegExp, SpriteName]> = [
  [/batata|potato|mandioca|cenoura|milho|fruta|ma[cç][aã]|banana|p[aã]o|comida|gr[aã]o|caf[eé]|tempero/i, 'produce'],
  [/espada|sword|adaga|l[aâ]mina|punhal|gládio|gladio/i, 'sword'],
  [/po[cç][aã]o|potion|elixir|frasco|filtro/i, 'potion'],
  [/ba[uú]|chest|caixa|cofre|arca/i, 'chest'],
  [/escudo|shield|broquel/i, 'shield'],
  [/picareta|pickaxe|machado|axe|enxada|martelo/i, 'pickaxe'],
  [/pedra|min[eé]rio|gema|gem|cristal|diamante|rubi|esmeralda|quartzo|ametista/i, 'gem'],
  [/arco|bow|flecha|besta/i, 'bow'],
  [/capacete|elmo|helmet|armadura|coroa/i, 'helmet'],
  [/cajado|staff|varinha|wand|orbe|bast[aã]o/i, 'staff'],
  [/livro|book|tomo|grim[oó]rio|manual|pergaminho/i, 'book'],
  [/bota|boot|cal[cç]ado|sand[aá]lia/i, 'boots'],
  [/anel|ring|amuleto|colar|pingente|joia|j[oó]ia/i, 'ring'],
];

const SPRITE_ORDER: SpriteName[] = [
  'sword',
  'potion',
  'chest',
  'shield',
  'pickaxe',
  'gem',
  'bow',
  'helmet',
  'staff',
  'book',
  'boots',
  'ring',
  'produce',
];

function hashText(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function pickSprite(product: { id: number; name: string }): SpriteName {
  const keywordMatch = KEYWORD_RULES.find(([pattern]) => pattern.test(product.name));
  if (keywordMatch) return keywordMatch[1];
  return SPRITE_ORDER[hashText(`${product.id}:${product.name}`) % SPRITE_ORDER.length]!;
}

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

const PATH_CACHE = new Map<SpriteName, Array<{ color: string; d: string }>>();

function getPaths(name: SpriteName) {
  let paths = PATH_CACHE.get(name);
  if (!paths) {
    paths = spritePaths(SPRITES[name]);
    PATH_CACHE.set(name, paths);
  }
  return paths;
}

interface ProductArtProps {
  product: { id: number; name: string };
  className?: string;
}

export function ProductArt({ product, className }: ProductArtProps) {
  const sprite = pickSprite(product);
  const paths = getPaths(sprite);
  return (
    <span
      className={`product-art product-art--${sprite}${className ? ` ${className}` : ''}`}
      data-sprite={sprite}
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
