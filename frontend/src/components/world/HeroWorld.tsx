import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useWorld } from '../../world/WorldContext';
import type { DayPhase } from '../../world/world';
import { Icon } from '../ui/Icon';
import { BiomeScene } from './BiomeScene';

const MERCHANT_LINES: Record<DayPhase, string> = {
  dawn: 'Amanheceu na clareira. Bom momento para conferir o que chegou ao balcão.',
  morning: 'Dia claro! O baú está organizado e o catálogo, atualizado pelo servidor.',
  afternoon: 'A tarde cai devagar. Veja se falta alguma coisa na sua mochila antes de seguir.',
  dusk: 'O sol está indo embora. Tochas acesas, balcão aberto — escolha com calma.',
  night: 'Noite na floresta. Cuidado com os olhos no escuro; leve uma tocha e volte sempre ao balcão.',
};

type AstroKind = 'sun' | 'moon';

export function HeroWorld() {
  const { hour, sky, setHourManual } = useWorld();
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<AstroKind | null>(null);
  const [dragKind, setDragKind] = useState<AstroKind | null>(null);

  const baseKind: AstroKind = hour >= 6 && hour < 18 ? 'sun' : 'moon';
  const active = dragKind ?? baseKind;
  const astro = active === 'sun' ? sky.sun : sky.moon;
  const moonValue = hour < 6 ? hour + 24 : hour;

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

  function applyPointer(kind: AstroKind, clientX: number) {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    if (rect.width === 0) return;
    const fraction = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    if (kind === 'sun') {
      setHourManual(6 + fraction * 12);
    } else {
      setHourManual((18 + fraction * 12) % 24);
    }
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    const kind = baseKind;
    dragRef.current = kind;
    setDragKind(kind);
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const kind = dragRef.current;
    if (!kind) return;
    event.preventDefault();
    applyPointer(kind, event.clientX);
  }

  function finishDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragKind(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function stepBy(delta: number) {
    if (active === 'sun') {
      setHourManual(Math.max(6, Math.min(18, hour + delta)));
    } else {
      const next = Math.max(18, Math.min(30, moonValue + delta));
      setHourManual(next % 24);
    }
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      stepBy(event.shiftKey ? -1.5 : -0.5);
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      stepBy(event.shiftKey ? 1.5 : 0.5);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setHourManual(active === 'sun' ? 6 : 18);
    } else if (event.key === 'End') {
      event.preventDefault();
      setHourManual(active === 'sun' ? 18 : 6);
    }
  }

  const astroStyle = {
    '--astro-x': astro.x.toFixed(4),
    '--astro-inv': (1 - astro.elevation).toFixed(4),
  } as CSSProperties;
  const valueNow = Math.round((active === 'sun' ? hour : moonValue) * 10) / 10;
  const ariaMin = active === 'sun' ? 6 : 18;
  const ariaMax = active === 'sun' ? 18 : 30;
  const astroLabel =
    active === 'sun'
      ? 'Sol: arraste ou use as setas para mudar o horário'
      : 'Lua: arraste ou use as setas para mudar o horário';

  return (
    <div className={`hero__world${dragKind ? ' hero__world--dragging' : ''}`} ref={rootRef}>
      <div className="hero__scene" aria-hidden="true">
        <BiomeScene biome="forest" sky={sky} hideAstro preserveAspectRatio="xMaxYMax slice" />
      </div>
      <div className="hero__astro-track" ref={trackRef}>
        <div
          role="slider"
          tabIndex={0}
          className={`hero__astro hero__astro--${active}`}
          style={astroStyle}
          aria-label={astroLabel}
          aria-valuemin={ariaMin}
          aria-valuemax={ariaMax}
          aria-valuenow={valueNow}
          aria-valuetext={`${sky.timeLabel}, ${sky.phaseLabel}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onKeyDown={handleKeyDown}
        >
          <span className="hero__astro-glow" aria-hidden="true" />
          <Icon name={active === 'sun' ? 'sun' : 'moon'} size={active === 'sun' ? 72 : 60} />
          <span className="hero__astro-hint" aria-hidden="true">
            Arraste
          </span>
        </div>
      </div>
      <p className="hero__merchant-bubble">
        <span className="hero__merchant-bubble-name">Mercador</span>
        {MERCHANT_LINES[sky.phase]}
      </p>
    </div>
  );
}
