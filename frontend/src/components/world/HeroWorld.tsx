import { useEffect, useRef } from 'react';
import { useWorld } from '../../world/WorldContext';
import { BiomeScene } from './BiomeScene';

export function HeroWorld() {
  const { sky } = useWorld();
  const rootRef = useRef<HTMLDivElement>(null);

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

  return (
    <div className="hero__world" ref={rootRef}>
      <div className="hero__scene" aria-hidden="true">
        <BiomeScene biome="forest" sky={sky} />
      </div>

      <div className="hero__ground" aria-hidden="true" />

      <div className="hero__actors" aria-hidden="true">
        <span className="hero__actor hero__actor--torch">
          <img
            className="hero__torch"
            src="/terraria/ui/torch.png"
            alt=""
            decoding="async"
            draggable={false}
          />
        </span>
        <span className="hero__actor hero__actor--slime">
          <img
            className="hero__slime"
            src="/terraria/creatures/blue-slime.png"
            alt=""
            decoding="async"
            draggable={false}
          />
        </span>
        <span className="hero__actor hero__actor--chest">
          <img
            className="hero__chest"
            src="/terraria/ui/chest-gold.png"
            alt=""
            decoding="async"
            draggable={false}
          />
        </span>
        <span className="hero__actor hero__actor--bunny">
          <img
            className="hero__bunny"
            src="/terraria/creatures/bunny.png"
            alt=""
            decoding="async"
            draggable={false}
          />
        </span>
        <span className="hero__actor hero__actor--jay">
          <img
            className="hero__jay"
            src="/terraria/creatures/blue-jay.png"
            alt=""
            decoding="async"
            draggable={false}
          />
        </span>
        <span className="hero__actor hero__actor--nurse">
          <img
            className="hero__nurse"
            src="/terraria/npc/nurse.png"
            alt=""
            decoding="async"
            draggable={false}
          />
        </span>
        <span className="hero__actor hero__actor--guide">
          <img
            className="hero__guide"
            src="/terraria/npc/guide.png"
            alt=""
            decoding="async"
            draggable={false}
          />
        </span>
        <span className="hero__actor hero__actor--merchant">
          <img
            className="hero__merchant"
            src="/terraria/npc/merchant.png"
            alt=""
            decoding="async"
            draggable={false}
          />
        </span>
      </div>

      <div className="hero__fireflies" aria-hidden="true">
        <span />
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
        draggable={false}
      />
    </div>
  );
}
