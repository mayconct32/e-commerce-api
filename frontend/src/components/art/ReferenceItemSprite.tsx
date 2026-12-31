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
    kind: 'Espada curta',
    description: 'Espada curta de cobre. Dano corpo a corpo de 7.',
    rarity: 'common',
  },
  {
    id: 'nightsEdge',
    name: 'Gume da Noite',
    originalName: "Night's Edge",
    kind: 'Espada larga',
    description: 'Espada larga de 40 de dano. Brilho violeta.',
    rarity: 'epic',
  },
  {
    id: 'terraBlade',
    name: 'Lâmina da Terra',
    originalName: 'Terra Blade',
    kind: 'Espada larga',
    description: 'Espada larga de 85 de dano. Dispara projéteis verdes.',
    rarity: 'legendary',
  },
  {
    id: 'zenith',
    name: 'Zênite',
    originalName: 'Zenith',
    kind: 'Espada lendária',
    description: 'Espada lendária de 190 de dano. Combina várias lâminas.',
    rarity: 'legendary',
  },
  {
    id: 'minishark',
    name: 'Mini Tubarão',
    originalName: 'Minishark',
    kind: 'Arma de repetição',
    description: 'Arma de repetição de 6 de dano. Consome munição.',
    rarity: 'rare',
  },
  {
    id: 'starfury',
    name: 'Fúria Estelar',
    originalName: 'Starfury',
    kind: 'Espada estelar',
    description: 'Espada estelar de 16 de dano. Invoca estrelas ao golpear.',
    rarity: 'rare',
  },
  {
    id: 'muramasa',
    name: 'Muramasa',
    originalName: 'Muramasa',
    kind: 'Katana',
    description: 'Katana rápida de 24 de dano. Encontrada na masmorra.',
    rarity: 'uncommon',
  },
  {
    id: 'magicMirror',
    name: 'Espelho Mágico',
    originalName: 'Magic Mirror',
    kind: 'Relíquia de viagem',
    description: 'Espelho que teleporta de volta ao ponto inicial do mundo.',
    rarity: 'uncommon',
  },
  {
    id: 'hermesBoots',
    name: 'Botas de Hermes',
    originalName: 'Hermes Boots',
    kind: 'Calçado alado',
    description: 'Botas que aumentam a velocidade de movimento em 40%.',
    rarity: 'uncommon',
  },
  {
    id: 'cloudInABottle',
    name: 'Nuvem em uma Garrafa',
    originalName: 'Cloud in a Bottle',
    kind: 'Frasco',
    description: 'Frasco que permite um salto duplo no ar.',
    rarity: 'uncommon',
  },
  {
    id: 'ankletOfTheWind',
    name: 'Tornozeleira do Vento',
    originalName: 'Anklet of the Wind',
    kind: 'Acessório',
    description: 'Acessório que aumenta a velocidade de movimento em 10%.',
    rarity: 'rare',
  },
  {
    id: 'bandOfRegeneration',
    name: 'Anel da Regeneração',
    originalName: 'Band of Regeneration',
    kind: 'Acessório',
    description: 'Acessório que regenera vida lentamente.',
    rarity: 'rare',
  },
  {
    id: 'healingPotion',
    name: 'Poção de Cura',
    originalName: 'Healing Potion',
    kind: 'Poção',
    description: 'Restaura 100 pontos de vida.',
    rarity: 'common',
  },
  {
    id: 'manaPotion',
    name: 'Poção de Mana',
    originalName: 'Mana Potion',
    kind: 'Poção',
    description: 'Restaura 50 pontos de mana.',
    rarity: 'common',
  },
  {
    id: 'lifeCrystal',
    name: 'Cristal de Vida',
    originalName: 'Life Crystal',
    kind: 'Cristal',
    description: 'Aumenta permanentemente a vida máxima em 20.',
    rarity: 'rare',
  },
  {
    id: 'fallenStar',
    name: 'Estrela Caída',
    originalName: 'Fallen Star',
    kind: 'Fragmento noturno',
    description: 'Restaura 20 de mana. Pode virar cristal de mana.',
    rarity: 'common',
  },
  {
    id: 'goldCoin',
    name: 'Moeda de Ouro',
    originalName: 'Gold Coin',
    kind: 'Moeda',
    description: 'Moeda de ouro. Vale 100 moedas de prata.',
    rarity: 'common',
  },
  {
    id: 'platinumCoin',
    name: 'Moeda de Platina',
    originalName: 'Platinum Coin',
    kind: 'Moeda',
    description: 'Moeda de platina. Vale 100 moedas de ouro.',
    rarity: 'rare',
  },
  {
    id: 'demoniteOre',
    name: 'Minério de Demonita',
    originalName: 'Demonite Ore',
    kind: 'Minério',
    description: 'Minério da Corrupção. Usado para forjar armas e armaduras.',
    rarity: 'uncommon',
  },
  {
    id: 'hellstoneBar',
    name: 'Barra de Hellstone',
    originalName: 'Hellstone Bar',
    kind: 'Barra',
    description: 'Barra do Submundo. Exige calor extremo para ser forjada.',
    rarity: 'rare',
  },
  {
    id: 'suspiciousLookingEye',
    name: 'Olho Suspeito',
    originalName: 'Suspicious Looking Eye',
    kind: 'Relíquia noturna',
    description: 'Invoca o Olho de Cthulhu durante a noite.',
    rarity: 'epic',
  },
];

/** Sprites oficiais de itens de Terraria (ver public/terraria/CREDITS.md). */
export const REFERENCE_SPRITES: Record<ReferenceItemId, string> = {
  copperShortsword: '/terraria/items/copper-shortsword.png',
  nightsEdge: '/terraria/items/nights-edge.png',
  terraBlade: '/terraria/items/terra-blade.png',
  zenith: '/terraria/items/zenith.png',
  minishark: '/terraria/items/minishark.png',
  starfury: '/terraria/items/starfury.png',
  muramasa: '/terraria/items/muramasa.png',
  magicMirror: '/terraria/items/magic-mirror.png',
  hermesBoots: '/terraria/items/hermes-boots.png',
  cloudInABottle: '/terraria/items/cloud-in-a-bottle.png',
  ankletOfTheWind: '/terraria/items/anklet-of-the-wind.png',
  bandOfRegeneration: '/terraria/items/band-of-regeneration.png',
  healingPotion: '/terraria/items/healing-potion.png',
  manaPotion: '/terraria/items/mana-potion.png',
  lifeCrystal: '/terraria/items/life-crystal.png',
  fallenStar: '/terraria/items/fallen-star.gif',
  goldCoin: '/terraria/items/gold-coin.png',
  platinumCoin: '/terraria/items/platinum-coin.png',
  demoniteOre: '/terraria/items/demonite-ore.png',
  hellstoneBar: '/terraria/items/hellstone-bar.png',
  suspiciousLookingEye: '/terraria/items/suspicious-looking-eye.png',
};

function normalizeItemName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

const REFERENCE_ITEMS_BY_NAME = new Map(
  REFERENCE_ITEMS.flatMap((item) => [
    [normalizeItemName(item.name), item] as const,
    [normalizeItemName(item.originalName), item] as const,
  ]),
);

/** Encontra a relíquia correspondente pelo nome em português ou inglês. */
export function findReferenceItem(name: string): ReferenceItemDefinition | undefined {
  return REFERENCE_ITEMS_BY_NAME.get(normalizeItemName(name));
}

export function ReferenceItemSprite({
  id,
  className,
}: {
  id: ReferenceItemId;
  className?: string;
}) {
  return (
    <span
      className={`reference-art reference-art--${id}${className ? ` ${className}` : ''}`}
      data-reference={id}
      aria-hidden="true"
    >
      <img loading="lazy" decoding="async" src={REFERENCE_SPRITES[id]} alt="" draggable={false} />
    </span>
  );
}

// Exportado apenas para validação de integridade em testes.
export const REFERENCE_SPRITE_IDS = Object.keys(REFERENCE_SPRITES) as ReferenceItemId[];
