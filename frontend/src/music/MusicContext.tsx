/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { BiomeId } from '../world/world';

export type TrackId =
  | 'journeys-beginning'
  | 'overworld-day'
  | 'night'
  | 'underground'
  | 'jungle'
  | 'corruption'
  | 'crimson'
  | 'the-hallow'
  | 'snow'
  | 'desert'
  | 'ocean-day';

export interface SoundtrackTrack {
  id: TrackId;
  title: string;
  originalTitle: string;
  context: string;
  src: string;
}

export const SOUNDTRACK: SoundtrackTrack[] = [
  {
    id: 'journeys-beginning',
    title: 'O Início da Jornada',
    originalTitle: "Journey's Beginning",
    context: 'Tela de título',
    src: '/terraria/audio/journeys-beginning.ogg',
  },
  {
    id: 'overworld-day',
    title: 'Superfície — Dia',
    originalTitle: 'Overworld Day',
    context: 'Floresta e clareiras',
    src: '/terraria/audio/overworld-day.ogg',
  },
  {
    id: 'night',
    title: 'Noite na Superfície',
    originalTitle: 'Night',
    context: 'Campos e florestas à noite',
    src: '/terraria/audio/night.ogg',
  },
  {
    id: 'underground',
    title: 'Subterrâneo',
    originalTitle: 'Underground',
    context: 'Cavernas e túneis',
    src: '/terraria/audio/underground.ogg',
  },
  {
    id: 'jungle',
    title: 'Selva',
    originalTitle: 'Jungle',
    context: 'Selva tropical',
    src: '/terraria/audio/jungle.ogg',
  },
  {
    id: 'corruption',
    title: 'Corrupção',
    originalTitle: 'Corruption',
    context: 'Abismos de ebonstone',
    src: '/terraria/audio/corruption.ogg',
  },
  {
    id: 'crimson',
    title: 'Carmesim',
    originalTitle: 'Crimson',
    context: 'Veias de crimstone',
    src: '/terraria/audio/crimson.ogg',
  },
  {
    id: 'the-hallow',
    title: 'Sagrado',
    originalTitle: 'The Hallow',
    context: 'Cristais e arco-íris',
    src: '/terraria/audio/the-hallow.ogg',
  },
  {
    id: 'snow',
    title: 'Neve',
    originalTitle: 'Snow',
    context: 'Tundra e pinheiros',
    src: '/terraria/audio/snow.ogg',
  },
  {
    id: 'desert',
    title: 'Deserto',
    originalTitle: 'Desert',
    context: 'Dunas e cactos',
    src: '/terraria/audio/desert.ogg',
  },
  {
    id: 'ocean-day',
    title: 'Oceano — Dia',
    originalTitle: 'Ocean Day',
    context: 'Praias e mar aberto',
    src: '/terraria/audio/ocean-day.ogg',
  },
];

const TRACK_BY_ID = Object.fromEntries(SOUNDTRACK.map((track) => [track.id, track])) as Record<
  TrackId,
  SoundtrackTrack
>;

export const BIOME_TRACK: Record<BiomeId, TrackId> = {
  forest: 'overworld-day',
  corruption: 'corruption',
  crimson: 'crimson',
  hallow: 'the-hallow',
  jungle: 'jungle',
  desert: 'desert',
  snow: 'snow',
  ocean: 'ocean-day',
  caverns: 'underground',
};

interface MusicContextValue {
  track: SoundtrackTrack;
  isPlaying: boolean;
  muted: boolean;
  volume: number;
  play: () => void;
  stop: () => void;
  next: () => void;
  prev: () => void;
  selectTrack: (id: TrackId, options?: { play?: boolean }) => void;
  playBiome: (biome: BiomeId) => void;
  toggleMuted: () => void;
  setVolume: (value: number) => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

const FALLBACK_TRACK = SOUNDTRACK[0]!;
const noop = () => {};
const fallbackValue: MusicContextValue = {
  track: FALLBACK_TRACK,
  isPlaying: false,
  muted: false,
  volume: 0.45,
  play: noop,
  stop: noop,
  next: noop,
  prev: noop,
  selectTrack: noop,
  playBiome: noop,
  toggleMuted: noop,
  setVolume: noop,
};

export function MusicProvider({ children }: { children: ReactNode }) {
  const [trackId, setTrackId] = useState<TrackId>('journeys-beginning');
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.45);
  const audioRef = useRef<HTMLAudioElement>(null);
  const isPlayingRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const userStoppedRef = useRef(false);
  const playRequestRef = useRef(0);
  const track = TRACK_BY_ID[trackId];

  const setPlaying = useCallback((playing: boolean) => {
    isPlayingRef.current = playing;
    setIsPlaying(playing);
  }, []);

  const attemptPlay = useCallback(
    (audio: HTMLAudioElement, options?: { fromUser?: boolean }) => {
      if (options?.fromUser) userStoppedRef.current = false;
      const request = ++playRequestRef.current;
      try {
        const result = audio.play();
        if (result && typeof result.then === 'function') {
          void result
            .then(() => {
              if (request === playRequestRef.current) setPlaying(true);
            })
            .catch(() => {
              if (request === playRequestRef.current) setPlaying(false);
            });
        } else {
          setPlaying(true);
        }
      } catch {
        if (request === playRequestRef.current) setPlaying(false);
      }
    },
    [setPlaying],
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
  }, [volume, muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.getAttribute('src') !== track.src) {
      audio.setAttribute('src', track.src);
    }
    if (pendingPlayRef.current) {
      pendingPlayRef.current = false;
      try {
        audio.load();
      } catch {
        // Ambientes de teste sem mídia nativa não precisam recarregar o elemento.
      }
      attemptPlay(audio, { fromUser: true });
    }
    // Sem play pendente, o arquivo nem é baixado: preload="none" e nenhum load()
    // no mount evitam ~800 KB de áudio antes da primeira interação.
  }, [attemptPlay, track.src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    // O navegador bloqueia autoplay sem gesto; em vez de iniciar o download do
    // áudio no carregamento, a primeira interação em qualquer parte do site
    // libera a trilha automaticamente. O botão de parar continua valendo.
    const handleGesture = (event: Event) => {
      if (userStoppedRef.current || isPlayingRef.current) return;
      const target = event.target;
      if (target instanceof Element && target.closest('.music-player')) return;
      attemptPlay(audio, { fromUser: true });
    };
    window.addEventListener('pointerdown', handleGesture);
    window.addEventListener('keydown', handleGesture);
    window.addEventListener('touchstart', handleGesture);
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
      window.removeEventListener('touchstart', handleGesture);
    };
  }, [attemptPlay]);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    userStoppedRef.current = false;
    attemptPlay(audio, { fromUser: true });
  }, [attemptPlay]);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    playRequestRef.current += 1;
    userStoppedRef.current = true;
    if (audio) {
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {
        // Alguns ambientes de teste não implementam currentTime.
      }
    }
    setPlaying(false);
  }, [setPlaying]);

  const selectTrack = useCallback(
    (id: TrackId, options?: { play?: boolean }) => {
      const shouldPlay = options?.play ?? false;
      if (shouldPlay) userStoppedRef.current = false;
      if (id === trackId) {
        if (shouldPlay) play();
        return;
      }
      pendingPlayRef.current = shouldPlay;
      setTrackId(id);
    },
    [play, trackId],
  );

  const advance = useCallback(
    (direction: 1 | -1) => {
      const currentIndex = SOUNDTRACK.findIndex((item) => item.id === trackId);
      const nextIndex = (currentIndex + direction + SOUNDTRACK.length) % SOUNDTRACK.length;
      const nextTrack = SOUNDTRACK[nextIndex]!;
      selectTrack(nextTrack.id, { play: true });
    },
    [selectTrack, trackId],
  );

  const next = useCallback(() => advance(1), [advance]);
  const prev = useCallback(() => advance(-1), [advance]);

  const playBiome = useCallback(
    (biome: BiomeId) => {
      selectTrack(BIOME_TRACK[biome], { play: true });
    },
    [selectTrack],
  );

  const toggleMuted = useCallback(() => setMuted((current) => !current), []);

  const setVolume = useCallback((value: number) => {
    setVolumeState(Math.max(0, Math.min(1, value)));
  }, []);

  const value = useMemo<MusicContextValue>(
    () => ({
      track,
      isPlaying,
      muted,
      volume,
      play,
      stop,
      next,
      prev,
      selectTrack,
      playBiome,
      toggleMuted,
      setVolume,
    }),
    [
      track,
      isPlaying,
      muted,
      volume,
      play,
      stop,
      next,
      prev,
      selectTrack,
      playBiome,
      toggleMuted,
      setVolume,
    ],
  );

  return (
    <MusicContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="none"
        onEnded={next}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
    </MusicContext.Provider>
  );
}

export function useMusic(): MusicContextValue {
  return useContext(MusicContext) ?? fallbackValue;
}
