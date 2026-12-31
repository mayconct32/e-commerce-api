import { useEffect, useRef, useState } from 'react';
import { useWorld } from '../../world/WorldContext';
import { BiomeScene } from './BiomeScene';

type HeroActorId = 'torch' | 'slime' | 'chest' | 'bunny' | 'jay' | 'nurse' | 'guide' | 'merchant';

interface HeroSpeech {
  actor: HeroActorId;
  name: string;
  text: string;
  nonce: number;
}

interface HeroActorLine {
  name: string;
  lines: string[];
}

const HERO_ACTORS: Array<{
  id: HeroActorId;
  imgClass: string;
  src: string;
  label: string;
}> = [
  {
    id: 'torch',
    imgClass: 'hero__torch',
    src: '/terraria/ui/torch.png',
    label: 'Tocar na tocha',
  },
  {
    id: 'slime',
    imgClass: 'hero__slime',
    src: '/terraria/creatures/blue-slime.png',
    label: 'Mexer com o slime',
  },
  {
    id: 'chest',
    imgClass: 'hero__chest',
    src: '/terraria/ui/chest-gold.png',
    label: 'Espiar o baú dourado',
  },
  {
    id: 'bunny',
    imgClass: 'hero__bunny',
    src: '/terraria/creatures/bunny.png',
    label: 'Acariciar o coelho',
  },
  {
    id: 'jay',
    imgClass: 'hero__jay',
    src: '/terraria/creatures/blue-jay.png',
    label: 'Observar o pássaro azul',
  },
  {
    id: 'nurse',
    imgClass: 'hero__nurse',
    src: '/terraria/npc/nurse.png',
    label: 'Conversar com a enfermeira',
  },
  {
    id: 'guide',
    imgClass: 'hero__guide',
    src: '/terraria/npc/guide.png',
    label: 'Pedir uma dica ao guia',
  },
  {
    id: 'merchant',
    imgClass: 'hero__merchant',
    src: '/terraria/npc/merchant.png',
    label: 'Conversar com o mercador',
  },
];

const HERO_LINES: Record<HeroActorId, HeroActorLine> = {
  merchant: {
    name: 'Mercador',
    lines: [
      'Ei, você aí! Quer dar uma olhada nos meus produtos?',
      'Ouro não cresce em árvore, mas eu aceito o seu.',
      'Tudo em promoção hoje. Menos a paciência do Guia.',
    ],
  },
  guide: {
    name: 'Guia',
    lines: [
      'A noite traz coisas piores que slimes. Leve tochas.',
      'Se ouvir um barulho estranho no subsolo, talvez seja melhor cavar com calma.',
      'Um bom começo: madeira, pedra e uma espada. O resto vem.',
    ],
  },
  nurse: {
    name: 'Enfermeira',
    lines: [
      'Você está com cara de quem brigou com um slime. Sete moedas e eu resolvo.',
      'Poção cura, mas não substitui dormir. E eu não atendo de graça.',
    ],
  },
  bunny: {
    name: 'Coelho',
    lines: [
      'O coelho ergue as orelhas e some num pulo.',
      'Ele para, te encara por um segundo e volta a comer capim.',
    ],
  },
  slime: {
    name: 'Slime',
    lines: ['Blup! Blup!', 'O slime quica de leve, sem tirar os olhos de você.'],
  },
  jay: {
    name: 'Pássaro azul',
    lines: ['O pássaro pia duas vezes e cruza o campo num rasante.'],
  },
  chest: {
    name: 'Baú dourado',
    lines: [
      'Você espia o baú dourado: as relíquias continuam lá dentro.',
      'Umas moedas tilintam lá dentro. O baú range.',
    ],
  },
  torch: {
    name: 'Tocha',
    lines: [
      'A chama estala e joga uma sombra comprida pela grama.',
      'O fogo crepita. Perto dele, até a noite parece menos ruim.',
    ],
  },
};

const SPEECH_DURATION_MS = 5200;
const POKE_DURATION_MS = 620;

export function HeroWorld() {
  const { sky } = useWorld();
  const rootRef = useRef<HTMLDivElement>(null);
  const speechTimerRef = useRef<number | null>(null);
  const pokeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastLineRef = useRef<Partial<Record<HeroActorId, number>>>({});
  const speechNonceRef = useRef(0);
  const [speech, setSpeech] = useState<HeroSpeech | null>(null);
  const [poked, setPoked] = useState<HeroActorId | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(hover: none)').matches) return;
    const root = rootRef.current;
    const hero = root?.closest<HTMLElement>('.hero');
    if (!root || !hero) return;
    let frame = 0;
    const handleMove = (event: PointerEvent) => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const rect = hero.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const px = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
        const py = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
        root.style.setProperty('--scene-px', px.toFixed(3));
        root.style.setProperty('--scene-py', py.toFixed(3));
      });
    };
    const handleLeave = () => {
      root.style.setProperty('--scene-px', '0');
      root.style.setProperty('--scene-py', '0');
    };
    hero.addEventListener('pointermove', handleMove);
    hero.addEventListener('pointerleave', handleLeave);
    return () => {
      window.cancelAnimationFrame(frame);
      hero.removeEventListener('pointermove', handleMove);
      hero.removeEventListener('pointerleave', handleLeave);
    };
  }, []);

  useEffect(
    () => () => {
      if (speechTimerRef.current !== null) window.clearTimeout(speechTimerRef.current);
      if (pokeTimerRef.current !== null) window.clearTimeout(pokeTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!speech) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSpeech(null);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [speech]);

  function handleActorClick(actorId: HeroActorId) {
    const actor = HERO_LINES[actorId];
    const previous = lastLineRef.current[actorId];
    const index = previous === undefined ? 0 : (previous + 1) % actor.lines.length;
    lastLineRef.current[actorId] = index;
    speechNonceRef.current += 1;
    setSpeech({
      actor: actorId,
      name: actor.name,
      text: actor.lines[index],
      nonce: speechNonceRef.current,
    });

    if (speechTimerRef.current !== null) window.clearTimeout(speechTimerRef.current);
    speechTimerRef.current = window.setTimeout(() => setSpeech(null), SPEECH_DURATION_MS);

    setPoked(null);
    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => setPoked(actorId));
    if (pokeTimerRef.current !== null) window.clearTimeout(pokeTimerRef.current);
    pokeTimerRef.current = window.setTimeout(() => setPoked(null), POKE_DURATION_MS);
  }

  return (
    <div className="hero__world" ref={rootRef}>
      <div className="hero__scene" aria-hidden="true">
        <BiomeScene biome="forest" sky={sky} priority />
      </div>

      <div className="hero__ground" aria-hidden="true" />

      <div
        className="hero__actors"
        role="group"
        aria-label="Personagens e objetos do acampamento"
      >
        {HERO_ACTORS.map((actor) => (
          <button
            key={actor.id}
            type="button"
            className={`hero__actor hero__actor--${actor.id}${
              poked === actor.id ? ' is-poked' : ''
            }`}
            aria-label={actor.label}
            onClick={() => handleActorClick(actor.id)}
          >
            <img
              className={actor.imgClass}
              src={actor.src}
              alt=""
              decoding="async"
              draggable={false}
            />
            {actor.id === 'chest' && (
              <span className="hero__chest-coins" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
              </span>
            )}
          </button>
        ))}
      </div>

      {speech && (
        <p className="hero__speech" key={speech.nonce} role="status" aria-live="polite">
          <strong className="hero__speech-name">{speech.name}</strong>
          <span>{speech.text}</span>
        </p>
      )}

      <div className="hero__fireflies" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      <div className="hero__leaves" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      <img
        className="hero__logo"
        src="/terraria/ui/terraria-logo.png"
        alt=""
        decoding="async"
        draggable={false}
      />
    </div>
  );
}
