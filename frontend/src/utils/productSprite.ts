export type SpriteName =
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

/** Escolhe uma ilustração decorativa determinística a partir do id e do nome. */
export function pickSprite(product: { id: number; name: string }): SpriteName {
  const keywordMatch = KEYWORD_RULES.find(([pattern]) => pattern.test(product.name));
  if (keywordMatch) return keywordMatch[1];
  return SPRITE_ORDER[hashText(`${product.id}:${product.name}`) % SPRITE_ORDER.length]!;
}
