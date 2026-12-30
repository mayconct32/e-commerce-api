export type CreatureKind = 'animal' | 'monster' | 'boss';

export type CreatureId =
  | 'bunny'
  | 'blueJay'
  | 'squirrel'
  | 'frog'
  | 'penguin'
  | 'goldfish'
  | 'blueSlime'
  | 'zombie'
  | 'demonEye'
  | 'eaterOfSouls'
  | 'harpy'
  | 'mimic'
  | 'vulture'
  | 'crimera'
  | 'pixie'
  | 'kingSlime'
  | 'eyeOfCthulhu'
  | 'eaterOfWorlds'
  | 'brainOfCthulhu'
  | 'queenBee'
  | 'skeletron'
  | 'deerclops'
  | 'wallOfFlesh'
  | 'queenSlime'
  | 'theDestroyer'
  | 'theTwins'
  | 'skeletronPrime'
  | 'plantera'
  | 'golem'
  | 'empressOfLight'
  | 'dukeFishron'
  | 'lunaticCultist'
  | 'moonLord';

export interface CreatureProfile {
  id: CreatureId;
  name: string;
  originalName: string;
  kind: CreatureKind;
  role: string;
  accent: string;
}

export const CREATURE_KIND_LABEL: Record<CreatureKind, string> = {
  animal: 'Animal',
  monster: 'Monstro',
  boss: 'Chefe',
};

export const CREATURE_KIND_PLURAL: Record<CreatureKind, string> = {
  animal: 'Animais',
  monster: 'Monstros',
  boss: 'Chefes',
};

export const CREATURE_KINDS: CreatureKind[] = ['animal', 'monster', 'boss'];

export const CREATURES: Record<CreatureId, CreatureProfile> = {
  bunny: {
    id: 'bunny',
    name: 'Coelho',
    originalName: 'Bunny',
    kind: 'animal',
    role: 'Salta pela grama',
    accent: '#e6c07a',
  },
  blueJay: {
    id: 'blueJay',
    name: 'Gaio-azul',
    originalName: 'Blue Jay',
    kind: 'animal',
    role: 'Pousa perto de baús',
    accent: '#6fb5f2',
  },
  squirrel: {
    id: 'squirrel',
    name: 'Esquilo',
    originalName: 'Squirrel',
    kind: 'animal',
    role: 'Guarda nozes nas árvores',
    accent: '#d49a5e',
  },
  frog: {
    id: 'frog',
    name: 'Sapo',
    originalName: 'Frog',
    kind: 'animal',
    role: 'Vive perto da água',
    accent: '#7fd46a',
  },
  penguin: {
    id: 'penguin',
    name: 'Pinguim',
    originalName: 'Penguin',
    kind: 'animal',
    role: 'Escorrega no gelo',
    accent: '#b7e6f2',
  },
  goldfish: {
    id: 'goldfish',
    name: 'Peixe-dourado',
    originalName: 'Goldfish',
    kind: 'animal',
    role: 'Nada em águas rasas',
    accent: '#ffb24d',
  },
  blueSlime: {
    id: 'blueSlime',
    name: 'Slime Azul',
    originalName: 'Blue Slime',
    kind: 'monster',
    role: 'Salta em direção ao herói',
    accent: '#5a9ff2',
  },
  zombie: {
    id: 'zombie',
    name: 'Zumbi',
    originalName: 'Zombie',
    kind: 'monster',
    role: 'Ronda durante a noite',
    accent: '#9fb46b',
  },
  demonEye: {
    id: 'demonEye',
    name: 'Olho Demoníaco',
    originalName: 'Demon Eye',
    kind: 'monster',
    role: 'Voa em bando à noite',
    accent: '#da6b6b',
  },
  eaterOfSouls: {
    id: 'eaterOfSouls',
    name: 'Devorador de Almas',
    originalName: 'Eater of Souls',
    kind: 'monster',
    role: 'Cerca a Corrupção',
    accent: '#b486e8',
  },
  harpy: {
    id: 'harpy',
    name: 'Harpia',
    originalName: 'Harpy',
    kind: 'monster',
    role: 'Ataca nas alturas',
    accent: '#e9c17a',
  },
  mimic: {
    id: 'mimic',
    name: 'Mímico',
    originalName: 'Mimic',
    kind: 'monster',
    role: 'Finge ser um baú',
    accent: '#c2915c',
  },
  vulture: {
    id: 'vulture',
    name: 'Urubu',
    originalName: 'Vulture',
    kind: 'monster',
    role: 'Circula pelo deserto',
    accent: '#c8a36a',
  },
  crimera: {
    id: 'crimera',
    name: 'Crimera',
    originalName: 'Crimera',
    kind: 'monster',
    role: 'Voa no Carmesim',
    accent: '#f27a6b',
  },
  pixie: {
    id: 'pixie',
    name: 'Fada',
    originalName: 'Pixie',
    kind: 'monster',
    role: 'Brilha no Sagrado',
    accent: '#ff9ed8',
  },
  kingSlime: {
    id: 'kingSlime',
    name: 'Rei Slime',
    originalName: 'King Slime',
    kind: 'boss',
    role: 'Coroa gigante de gel',
    accent: '#5a9ff2',
  },
  eyeOfCthulhu: {
    id: 'eyeOfCthulhu',
    name: 'Olho de Cthulhu',
    originalName: 'Eye of Cthulhu',
    kind: 'boss',
    role: 'Abre a noite com olhos',
    accent: '#da6b6b',
  },
  eaterOfWorlds: {
    id: 'eaterOfWorlds',
    name: 'Devorador de Mundos',
    originalName: 'Eater of Worlds',
    kind: 'boss',
    role: 'Serpente da Corrupção',
    accent: '#b486e8',
  },
  brainOfCthulhu: {
    id: 'brainOfCthulhu',
    name: 'Cérebro de Cthulhu',
    originalName: 'Brain of Cthulhu',
    kind: 'boss',
    role: 'Coração do Carmesim',
    accent: '#f27a6b',
  },
  queenBee: {
    id: 'queenBee',
    name: 'Abelha Rainha',
    originalName: 'Queen Bee',
    kind: 'boss',
    role: 'Defende a colmeia da selva',
    accent: '#f2c14e',
  },
  skeletron: {
    id: 'skeletron',
    name: 'Skeletron',
    originalName: 'Skeletron',
    kind: 'boss',
    role: 'Guardião da masmorra',
    accent: '#c8c2b4',
  },
  deerclops: {
    id: 'deerclops',
    name: 'Ciclope Cervo',
    originalName: 'Deerclops',
    kind: 'boss',
    role: 'Gigante do gelo',
    accent: '#a8d8f0',
  },
  wallOfFlesh: {
    id: 'wallOfFlesh',
    name: 'Parede de Carne',
    originalName: 'Wall of Flesh',
    kind: 'boss',
    role: 'Marca o Hardmode',
    accent: '#d86b5a',
  },
  queenSlime: {
    id: 'queenSlime',
    name: 'Rainha Slime',
    originalName: 'Queen Slime',
    kind: 'boss',
    role: 'Cristal do Sagrado',
    accent: '#7fd6ff',
  },
  theDestroyer: {
    id: 'theDestroyer',
    name: 'O Destruidor',
    originalName: 'The Destroyer',
    kind: 'boss',
    role: 'Serpente mecânica',
    accent: '#b8c2d6',
  },
  theTwins: {
    id: 'theTwins',
    name: 'Os Gêmeos',
    originalName: 'The Twins',
    kind: 'boss',
    role: 'Dois olhos mecânicos',
    accent: '#e0a45a',
  },
  skeletronPrime: {
    id: 'skeletronPrime',
    name: 'Esqueleto Prime',
    originalName: 'Skeletron Prime',
    kind: 'boss',
    role: 'Crânio com quatro braços',
    accent: '#cfd6e2',
  },
  plantera: {
    id: 'plantera',
    name: 'Plantera',
    originalName: 'Plantera',
    kind: 'boss',
    role: 'Brota na selva',
    accent: '#7fd46a',
  },
  golem: {
    id: 'golem',
    name: 'Golem',
    originalName: 'Golem',
    kind: 'boss',
    role: 'Acorda no templo',
    accent: '#d49a5e',
  },
  empressOfLight: {
    id: 'empressOfLight',
    name: 'Imperatriz da Luz',
    originalName: 'Empress of Light',
    kind: 'boss',
    role: 'Brilha no Sagrado',
    accent: '#ffe08a',
  },
  dukeFishron: {
    id: 'dukeFishron',
    name: 'Duque Peixe-Dragão',
    originalName: 'Duke Fishron',
    kind: 'boss',
    role: 'Senhor dos mares',
    accent: '#5fb6d9',
  },
  lunaticCultist: {
    id: 'lunaticCultist',
    name: 'Cultista Lunático',
    originalName: 'Lunatic Cultist',
    kind: 'boss',
    role: 'Convoca a lua',
    accent: '#a486e8',
  },
  moonLord: {
    id: 'moonLord',
    name: 'Senhor da Lua',
    originalName: 'Moon Lord',
    kind: 'boss',
    role: 'Último chefe do mundo',
    accent: '#c58bf5',
  },
};

export const CREATURE_ORDER = Object.keys(CREATURES) as CreatureId[];

export function creaturesByKind(kind: CreatureKind): CreatureId[] {
  return CREATURE_ORDER.filter((id) => CREATURES[id].kind === kind);
}
