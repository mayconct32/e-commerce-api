import type { CreatureId } from './creatures';

export type BiomeId =
  | 'forest'
  | 'corruption'
  | 'crimson'
  | 'hallow'
  | 'jungle'
  | 'desert'
  | 'snow'
  | 'ocean'
  | 'caverns';

export type NpcId =
  | 'merchant'
  | 'guide'
  | 'nurse'
  | 'armsDealer'
  | 'demolitionist'
  | 'goblinTinkerer'
  | 'dryad'
  | 'wizard'
  | 'mechanic'
  | 'clothier'
  | 'travelingMerchant'
  | 'angler'
  | 'zoologist'
  | 'golfer'
  | 'partyGirl'
  | 'tavernkeep'
  | 'truffle'
  | 'pirate';

export type DayPhase = 'dawn' | 'morning' | 'afternoon' | 'dusk' | 'night';

export interface NpcProfile {
  id: NpcId;
  name: string;
  originalName: string;
  role: string;
  accent: string;
}

export const NPCS: Record<NpcId, NpcProfile> = {
  merchant: {
    id: 'merchant',
    name: 'Mercador',
    originalName: 'Merchant',
    role: 'Vende itens no balcão',
    accent: '#e8b23a',
  },
  guide: {
    id: 'guide',
    name: 'Guia',
    originalName: 'Guide',
    role: 'Aponta caminhos e receitas',
    accent: '#8fbe4f',
  },
  nurse: {
    id: 'nurse',
    name: 'Enfermeira',
    originalName: 'Nurse',
    role: 'Cura ferimentos por moedas',
    accent: '#f2a0b5',
  },
  armsDealer: {
    id: 'armsDealer',
    name: 'Vendedor de Armas',
    originalName: 'Arms Dealer',
    role: 'Vende armas e munição',
    accent: '#e0715c',
  },
  demolitionist: {
    id: 'demolitionist',
    name: 'Demolidor',
    originalName: 'Demolitionist',
    role: 'Vende explosivos',
    accent: '#ff9a4d',
  },
  goblinTinkerer: {
    id: 'goblinTinkerer',
    name: 'Goblin Engenheiro',
    originalName: 'Goblin Tinkerer',
    role: 'Recombina acessórios',
    accent: '#9fcf63',
  },
  dryad: {
    id: 'dryad',
    name: 'Dríade',
    originalName: 'Dryad',
    role: 'Vende sementes e itens naturais',
    accent: '#8fe36a',
  },
  wizard: {
    id: 'wizard',
    name: 'Mago',
    originalName: 'Wizard',
    role: 'Vende magias e livros',
    accent: '#8ab9ff',
  },
  mechanic: {
    id: 'mechanic',
    name: 'Mecânica',
    originalName: 'Mechanic',
    role: 'Vende fios e mecanismos',
    accent: '#ffb04f',
  },
  clothier: {
    id: 'clothier',
    name: 'Alfaiate',
    originalName: 'Clothier',
    role: 'Vende roupas e chapéus',
    accent: '#b991cf',
  },
  travelingMerchant: {
    id: 'travelingMerchant',
    name: 'Mercador Viajante',
    originalName: 'Traveling Merchant',
    role: 'Aparece com estoque variado',
    accent: '#f2c14e',
  },
  angler: {
    id: 'angler',
    name: 'Pescador',
    originalName: 'Angler',
    role: 'Pede peixes e dá recompensas',
    accent: '#ffd45e',
  },
  zoologist: {
    id: 'zoologist',
    name: 'Zoóloga',
    originalName: 'Zoologist',
    role: 'Registra criaturas no bestiário',
    accent: '#d9a35f',
  },
  golfer: {
    id: 'golfer',
    name: 'Golfista',
    originalName: 'Golfer',
    role: 'Vende tacadas e ferramentas de golfe',
    accent: '#8fce7a',
  },
  partyGirl: {
    id: 'partyGirl',
    name: 'Garota da Festa',
    originalName: 'Party Girl',
    role: 'Vende itens de festa',
    accent: '#ff8ac2',
  },
  tavernkeep: {
    id: 'tavernkeep',
    name: 'Taberneiro',
    originalName: 'Tavernkeep',
    role: 'Defende a taverna e vende canecas',
    accent: '#d6a15c',
  },
  truffle: {
    id: 'truffle',
    name: 'Cogumelo',
    originalName: 'Truffle',
    role: 'Vende itens de cogumelo',
    accent: '#7fb6ff',
  },
  pirate: {
    id: 'pirate',
    name: 'Pirata',
    originalName: 'Pirate',
    role: 'Vende armas e mapas do mar',
    accent: '#e57a5f',
  },
};

export interface BiomeResident {
  npc: NpcId;
  line: string;
}

export interface BiomeDefinition {
  id: BiomeId;
  name: string;
  originalName: string;
  tagline: string;
  description: string;
  materialLabel: string;
  accent: string;
  accentDark: string;
  creature: CreatureId;
  skyTint: string;
  skyTintOpacity: number;
  residents: BiomeResident[];
}

export const BIOME_ORDER: BiomeId[] = [
  'forest',
  'corruption',
  'crimson',
  'hallow',
  'jungle',
  'desert',
  'snow',
  'ocean',
  'caverns',
];

export const BIOMES: Record<BiomeId, BiomeDefinition> = {
  forest: {
    id: 'forest',
    name: 'Floresta',
    originalName: 'Forest',
    tagline: 'Grama, terra e madeira',
    description: 'Clareira de grama, terra e árvores com casa de madeira.',
    materialLabel: 'Terra · Grama · Madeira',
    accent: '#8fbe4f',
    accentDark: '#355f2a',
    creature: 'bunny',
    skyTint: '#9fd4c8',
    skyTintOpacity: 0.06,
    residents: [
      {
        npc: 'merchant',
        line: 'O catálogo fica no balcão. Escolha os itens e monte o saco.',
      },
      {
        npc: 'guide',
        line: 'Cada bioma tem moradores próprios. Troque de aba para ver a cena.',
      },
      {
        npc: 'zoologist',
        line: 'O bestiário registra cada criatura encontrada pelo mundo.',
      },
    ],
  },
  corruption: {
    id: 'corruption',
    name: 'Corrupção',
    originalName: 'The Corruption',
    tagline: 'Pedra negra e árvores retorcidas',
    description: 'Chão roxo, ebonstone e abismos com luz fria.',
    materialLabel: 'Ebonstone · Grama roxa · Madeira retorcida',
    accent: '#b486e8',
    accentDark: '#3c245c',
    creature: 'eaterOfSouls',
    skyTint: '#7a54a8',
    skyTintOpacity: 0.24,
    residents: [
      {
        npc: 'clothier',
        line: 'Tecido grosso para noite fria. O abismo fica depois da curva.',
      },
    ],
  },
  crimson: {
    id: 'crimson',
    name: 'Carmesim',
    originalName: 'The Crimson',
    tagline: 'Pedra vermelha e veias',
    description: 'Terreno vermelho com crimstone, veias e corações.',
    materialLabel: 'Crimstone · Grama carmesim · Tecido vivo',
    accent: '#f27a6b',
    accentDark: '#5e1f24',
    creature: 'crimera',
    skyTint: '#a73d47',
    skyTintOpacity: 0.24,
    residents: [
      {
        npc: 'armsDealer',
        line: 'Aqui até a pedra range. Teste uma lâmina antes de descer.',
      },
    ],
  },
  hallow: {
    id: 'hallow',
    name: 'Sagrado',
    originalName: 'The Hallow',
    tagline: 'Cristais e flores coloridas',
    description: 'Pearlstone, árvores cor-de-rosa e pontos de luz no ar.',
    materialLabel: 'Pearlstone · Cristal · Madeira encantada',
    accent: '#f4a7dd',
    accentDark: '#4a376e',
    creature: 'pixie',
    skyTint: '#e6a6d8',
    skyTintOpacity: 0.14,
    residents: [
      {
        npc: 'wizard',
        line: 'Os cristais guardam luz depois do pôr do sol.',
      },
      {
        npc: 'nurse',
        line: 'Voltou inteiro da exploração? Beba água e descanse.',
      },
      {
        npc: 'partyGirl',
        line: 'Hoje tem festa no Sagrado. Confete não causa dano.',
      },
    ],
  },
  jungle: {
    id: 'jungle',
    name: 'Selva',
    originalName: 'Jungle',
    tagline: 'Cipós, lama e madeira rica',
    description: 'Árvores enormes, cipós, lama e templos antigos.',
    materialLabel: 'Madeira rica · Lama · Tijolo de selva',
    accent: '#b7e36a',
    accentDark: '#2b5223',
    creature: 'plantera',
    skyTint: '#6eb26e',
    skyTintOpacity: 0.16,
    residents: [
      {
        npc: 'dryad',
        line: 'A selva cresce sobre ruínas. Ande devagar e escute as folhas.',
      },
      {
        npc: 'truffle',
        line: 'Cogumelos brilham no escuro. Traga mudas para plantar.',
      },
    ],
  },
  desert: {
    id: 'desert',
    name: 'Deserto',
    originalName: 'Desert',
    tagline: 'Areia, cactos e ruínas',
    description: 'Dunas, cactos, palmeiras e arenito sob o calor.',
    materialLabel: 'Areia · Areia endurecida · Arenito · Madeira de palmeira',
    accent: '#ecc56d',
    accentDark: '#6b4d24',
    creature: 'vulture',
    skyTint: '#f0c079',
    skyTintOpacity: 0.1,
    residents: [
      {
        npc: 'travelingMerchant',
        line: 'Areia por todo lado, mas a rota do empório é boa.',
      },
      {
        npc: 'golfer',
        line: 'Campo aberto, tacada longa. Só cuidado com os buracos.',
      },
    ],
  },
  snow: {
    id: 'snow',
    name: 'Neve',
    originalName: 'Snow',
    tagline: 'Neve, gelo e pinheiros',
    description: 'Montanhas geladas, pinheiros e lago congelado.',
    materialLabel: 'Bloco de neve · Gelo · Madeira boreal',
    accent: '#b9e6f7',
    accentDark: '#355a73',
    creature: 'deerclops',
    skyTint: '#bcdbf2',
    skyTintOpacity: 0.12,
    residents: [
      {
        npc: 'mechanic',
        line: 'Cuidado com o gelo fino. Trilhos e fios eu conserto.',
      },
    ],
  },
  ocean: {
    id: 'ocean',
    name: 'Oceano',
    originalName: 'Ocean',
    tagline: 'Areia, água salgada e palmeiras',
    description: 'Praia de areia, píer de madeira e mar aberto.',
    materialLabel: 'Areia · Madeira de palmeira · Coral',
    accent: '#6fd5e8',
    accentDark: '#20536b',
    creature: 'dukeFishron',
    skyTint: '#82cfe8',
    skyTintOpacity: 0.12,
    residents: [
      {
        npc: 'angler',
        line: 'No fim do mapa sempre tem um peixe maior. Traga isca.',
      },
      {
        npc: 'pirate',
        line: 'Canhão bom é canhão limpo. O mar guarda o resto.',
      },
    ],
  },
  caverns: {
    id: 'caverns',
    name: 'Cavernas',
    originalName: 'Underground & Caverns',
    tagline: 'Pedra, minérios e tochas',
    description: 'Túneis de pedra, veios de minério, água e tochas.',
    materialLabel: 'Pedra · Argila · Minérios · Obsidiana',
    accent: '#f3b85b',
    accentDark: '#3c2a25',
    creature: 'mimic',
    skyTint: '#1a1d2e',
    skyTintOpacity: 0.4,
    residents: [
      {
        npc: 'demolitionist',
        line: 'Se a parede atrapalhar, é só chamar. Acenda longe da pedra.',
      },
      {
        npc: 'goblinTinkerer',
        line: 'Engrenagem boa não explode duas vezes. O que você procura?',
      },
      {
        npc: 'tavernkeep',
        line: 'A taverna fica logo depois da curva. Traga canecas vazias.',
      },
    ],
  },
};

interface SkyKeyframe {
  at: number;
  top: string;
  mid: string;
  horizon: string;
  glow: string;
  cloud: string;
  daylight: number;
  stars: number;
}

const SKY_KEYFRAMES: readonly SkyKeyframe[] = [
  {
    at: 0,
    top: '#061225',
    mid: '#0e2038',
    horizon: '#1c3150',
    glow: '#334b72',
    cloud: '#3a4b6e',
    daylight: 0,
    stars: 1,
  },
  {
    at: 4.5,
    top: '#07152b',
    mid: '#162a48',
    horizon: '#3b3e63',
    glow: '#7b4f73',
    cloud: '#5a5a7c',
    daylight: 0.08,
    stars: 0.95,
  },
  {
    at: 6,
    top: '#244b7b',
    mid: '#9a5d7b',
    horizon: '#f29a67',
    glow: '#ffd08a',
    cloud: '#f6b49c',
    daylight: 0.46,
    stars: 0.45,
  },
  {
    at: 7.5,
    top: '#3f83b8',
    mid: '#8cc4df',
    horizon: '#ffdf9f',
    glow: '#fff2b8',
    cloud: '#f4f8fa',
    daylight: 0.86,
    stars: 0.08,
  },
  {
    at: 10,
    top: '#2f86c8',
    mid: '#71bfe8',
    horizon: '#c4edf3',
    glow: '#fff5c6',
    cloud: '#ffffff',
    daylight: 1,
    stars: 0,
  },
  {
    at: 15,
    top: '#3585c2',
    mid: '#83c1dd',
    horizon: '#e8e3bb',
    glow: '#ffe3a0',
    cloud: '#fdf5dc',
    daylight: 0.98,
    stars: 0,
  },
  {
    at: 17.5,
    top: '#4b5c9a',
    mid: '#b0607a',
    horizon: '#ff9b5e',
    glow: '#ffd27a',
    cloud: '#f7b48f',
    daylight: 0.64,
    stars: 0.22,
  },
  {
    at: 18.4,
    top: '#262f60',
    mid: '#71456d',
    horizon: '#b85e5c',
    glow: '#e58e6c',
    cloud: '#b57c8c',
    daylight: 0.42,
    stars: 0.62,
  },
  {
    at: 19.6,
    top: '#101d3c',
    mid: '#1d2f52',
    horizon: '#334160',
    glow: '#4a4f78',
    cloud: '#46506f',
    daylight: 0.16,
    stars: 0.9,
  },
  {
    at: 21,
    top: '#071328',
    mid: '#0f2039',
    horizon: '#1d304e',
    glow: '#314668',
    cloud: '#3a4a6c',
    daylight: 0,
    stars: 1,
  },
  {
    at: 24,
    top: '#061225',
    mid: '#0e2038',
    horizon: '#1c3150',
    glow: '#334b72',
    cloud: '#3a4b6e',
    daylight: 0,
    stars: 1,
  },
];

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const value = clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean;
  const parsed = Number.parseInt(value, 16);
  return [(parsed >> 16) & 255, (parsed >> 8) & 255, parsed & 255];
}

function rgbToHex([red, green, blue]: Rgb): string {
  const channel = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value)))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(red)}${channel(green)}${channel(blue)}`;
}

function mixColor(from: string, to: string, amount: number): string {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  return rgbToHex([
    a[0] + (b[0] - a[0]) * amount,
    a[1] + (b[1] - a[1]) * amount,
    a[2] + (b[2] - a[2]) * amount,
  ]);
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  if (edge0 === edge1) return value < edge0 ? 0 : 1;
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function normalizeHour(hour: number): number {
  if (!Number.isFinite(hour)) return 0;
  return ((hour % 24) + 24) % 24;
}

export function formatWorldHour(hour: number): string {
  const minutes = Math.round(normalizeHour(hour) * 60) % (24 * 60);
  const hh = Math.floor(minutes / 60)
    .toString()
    .padStart(2, '0');
  const mm = (minutes % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export interface AstroState {
  /** Posição horizontal normalizada (0 = nasce à esquerda, 1 = se põe à direita). */
  x: number;
  /** Elevação normalizada (0 = horizonte, 1 = zênite). */
  elevation: number;
  opacity: number;
}

export interface SkyState {
  hour: number;
  phase: DayPhase;
  phaseLabel: string;
  timeLabel: string;
  top: string;
  middle: string;
  horizon: string;
  glow: string;
  cloud: string;
  daylight: number;
  starsOpacity: number;
  sun: AstroState;
  moon: AstroState;
  /** Variáveis CSS aplicadas ao contêiner mundial. */
  cssVars: Record<string, string>;
}

function phaseFromHour(hour: number): { phase: DayPhase; label: string } {
  if (hour >= 5 && hour < 7) return { phase: 'dawn', label: 'Amanhecer' };
  if (hour >= 7 && hour < 12) return { phase: 'morning', label: 'Manhã' };
  if (hour >= 12 && hour < 17) return { phase: 'afternoon', label: 'Tarde' };
  if (hour >= 17 && hour < 19.5) return { phase: 'dusk', label: 'Pôr do sol' };
  return { phase: 'night', label: 'Noite' };
}

export function getSkyState(rawHour: number): SkyState {
  const hour = normalizeHour(rawHour);
  let from = SKY_KEYFRAMES[0];
  let to = SKY_KEYFRAMES[SKY_KEYFRAMES.length - 1]!;
  for (let index = 0; index < SKY_KEYFRAMES.length - 1; index += 1) {
    const current = SKY_KEYFRAMES[index]!;
    const next = SKY_KEYFRAMES[index + 1]!;
    if (hour >= current.at && hour <= next.at) {
      from = current;
      to = next;
      break;
    }
  }
  const span = Math.max(to.at - from.at, 1);
  const amount = clamp01((hour - from.at) / span);

  const top = mixColor(from.top, to.top, amount);
  const middle = mixColor(from.mid, to.mid, amount);
  const horizon = mixColor(from.horizon, to.horizon, amount);
  const glow = mixColor(from.glow, to.glow, amount);
  const cloud = mixColor(from.cloud, to.cloud, amount);
  const daylight = from.daylight + (to.daylight - from.daylight) * amount;
  const starsOpacity = from.stars + (to.stars - from.stars) * amount;

  const sunT = clamp01((hour - 6) / 12);
  const sunOpacity =
    hour >= 5.5 && hour <= 18.5
      ? Math.min(smoothstep(5.5, 6.5, hour), 1 - smoothstep(17.5, 18.5, hour))
      : 0;
  const moonT = clamp01((((hour - 18 + 24) % 24) / 12));
  const moonOpacity =
    hour >= 17.5 || hour <= 6.5
      ? hour >= 17.5
        ? smoothstep(17.5, 18.5, hour)
        : 1 - smoothstep(5.5, 6.5, hour)
      : 0;

  const sun: AstroState = {
    x: sunT,
    elevation: Math.sin(Math.PI * sunT),
    opacity: sunOpacity,
  };
  const moon: AstroState = {
    x: moonT,
    elevation: Math.sin(Math.PI * moonT),
    opacity: moonOpacity,
  };

  const { phase, label } = phaseFromHour(hour);
  const canvas = mixColor(mixColor(top, middle, 0.35), '#08120e', 0.78);
  const cardGlow = mixColor(horizon, '#0c1812', 0.72);
  const timeLabel = formatWorldHour(hour);
  const cssVars: Record<string, string> = {
    '--sky-top': top,
    '--sky-mid': middle,
    '--sky-horizon': horizon,
    '--sky-glow': glow,
    '--sky-cloud': cloud,
    '--world-canvas': canvas,
    '--world-card-glow': cardGlow,
    '--world-daylight': daylight.toFixed(3),
    '--world-night': (1 - daylight).toFixed(3),
    '--world-star-opacity': starsOpacity.toFixed(3),
    '--world-sun-x': sun.x.toFixed(4),
    '--world-sun-elevation': sun.elevation.toFixed(4),
    '--world-sun-opacity': sun.opacity.toFixed(3),
    '--world-moon-x': moon.x.toFixed(4),
    '--world-moon-elevation': moon.elevation.toFixed(4),
    '--world-moon-opacity': moon.opacity.toFixed(3),
    '--world-hour': hour.toFixed(3),
  };

  return {
    hour,
    phase,
    phaseLabel: label,
    timeLabel,
    top,
    middle,
    horizon,
    glow,
    cloud,
    daylight,
    starsOpacity,
    sun,
    moon,
    cssVars,
  };
}

/** Normaliza nomes de produtos para cruzar com a curadoria de origem. */
function normalizeProductName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

interface BiomeItemRule {
  pattern: RegExp;
  biomes: BiomeId[];
}

/**
 * Curadoria de origem real dos itens de Terraria. Só entra nesta lista o que
 * tem relação concreta com o bioma (fonte, baú, altar, crafting ou geração).
 * Itens sem bioma fixo — masmorra, ilhas flutuantes, submundo, moedas, poções —
 * continuam no catálogo, sem serem forçados em uma aba.
 */
const BIOME_ITEM_RULES: BiomeItemRule[] = [
  {
    pattern: /^(espada curta de cobre|copper shortsword)$/,
    biomes: ['forest'],
  },
  {
    pattern: /^(lamina da terra|terra blade)$/,
    biomes: ['hallow'],
  },
  {
    pattern: /^(espelho magico|magic mirror)$/,
    biomes: ['caverns', 'snow'],
  },
  {
    pattern: /^(botas de hermes|hermes boots)$/,
    biomes: ['caverns', 'snow'],
  },
  {
    pattern: /^(nuvem em uma garrafa|cloud in a bottle)$/,
    biomes: ['caverns', 'snow'],
  },
  {
    pattern: /^(tornezeleira do vento|anklet of the wind)$/,
    biomes: ['jungle'],
  },
  {
    pattern: /^(anel da regeneracao|band of regeneration)$/,
    biomes: ['caverns', 'snow'],
  },
  {
    pattern: /^(cristal de vida|life crystal)$/,
    biomes: ['caverns'],
  },
  {
    pattern: /^(minerio de demonita|demonite ore)$/,
    biomes: ['corruption'],
  },
  {
    pattern: /^(olho suspeito|suspicious looking eye)$/,
    biomes: ['corruption', 'crimson'],
  },
];

/** Devolve os biomas reais de um produto, sem inventar relação por posição. */
export function getProductBiomes(product: { name: string }): BiomeId[] {
  const normalized = normalizeProductName(product.name);
  const rule = BIOME_ITEM_RULES.find(({ pattern }) => pattern.test(normalized));
  return rule ? [...rule.biomes] : [];
}

/** Conta itens sem bioma fixo para explicar a curadoria na interface. */
export function countProductsWithoutBiome(products: Array<{ name: string }>): number {
  return products.reduce(
    (total, product) => total + (getProductBiomes(product).length === 0 ? 1 : 0),
    0,
  );
}

/**
 * Agrupa produtos ativos em biomas apenas para a curadoria visual da home.
 * A API não expõe categorias: o agrupamento é local, estável e não altera
 * nenhum dado comercial.
 */
export function groupProductsByBiome<T extends { id: number; name: string }>(
  products: T[],
): Record<BiomeId, T[]> {
  const groups = Object.fromEntries(BIOME_ORDER.map((biome) => [biome, [] as T[]])) as Record<
    BiomeId,
    T[]
  >;
  const ordered = [...products].sort((a, b) => a.id - b.id);
  ordered.forEach((product) => {
    for (const biome of getProductBiomes(product)) {
      groups[biome].push(product);
    }
  });
  return groups;
}
