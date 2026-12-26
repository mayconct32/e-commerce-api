import type { CSSProperties } from 'react';
import { useWorld } from '../../world/WorldContext';
import { Icon } from '../ui/Icon';

const PRESETS: Array<{ label: string; hour: number }> = [
  { label: 'Amanhecer', hour: 6.3 },
  { label: 'Meio-dia', hour: 12 },
  { label: 'Pôr do sol', hour: 18.2 },
  { label: 'Noite', hour: 22 },
];

export function WorldCycleControls({ helpId = 'world-cycle-help' }: { helpId?: string }) {
  const { hour, auto, sky, setHourManual, setAuto } = useWorld();
  const sliderValue = Math.min(23.9, Math.max(0, Math.round(hour * 10) / 10));
  const style = { '--clock-pct': `${(hour / 24) * 100}%` } as CSSProperties;

  return (
    <div className="world-clock" role="group" aria-label="Ciclo de dia e noite">
      <div className="world-clock__head">
        <span className="world-clock__icon" aria-hidden="true">
          <Icon name={sky.phase === 'night' ? 'moon' : 'sun'} size={22} />
        </span>
        <div className="world-clock__readout">
          <p className="world-clock__kicker">Relógio do mundo</p>
          <p className="world-clock__value">
            <strong>{sky.phaseLabel}</strong>
            <span aria-hidden="true">·</span>
            <span className="world-clock__time">{sky.timeLabel}</span>
          </p>
        </div>
        <span className={`world-clock__mode${auto ? ' world-clock__mode--auto' : ''}`}>
          {auto ? 'Automático' : 'Manual'}
        </span>
      </div>

      <div className="world-clock__slider-wrap" style={style}>
        <input
          type="range"
          className="world-clock__slider"
          min={0}
          max={23.9}
          step={0.1}
          value={sliderValue}
          aria-label="Horário do mundo"
          aria-valuetext={`${sky.timeLabel}, ${sky.phaseLabel}`}
          onChange={(event) => setHourManual(Number(event.target.value))}
        />
        <div className="world-clock__ticks" aria-hidden="true">
          <span>00h</span>
          <span>06h</span>
          <span>12h</span>
          <span>18h</span>
          <span>24h</span>
        </div>
      </div>

      <div className="world-clock__presets" role="group" aria-label="Atalhos de horário">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className="world-clock__preset"
            onClick={() => setHourManual(preset.hour)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="world-clock__footer">
        <p id={helpId} className="world-clock__help">
          Arraste o sol ou a lua no céu, use as setas no astro ou a barra acima.
        </p>
        <button
          type="button"
          className="world-clock__toggle"
          onClick={() => setAuto(!auto)}
        >
          <Icon name={auto ? 'pause' : 'play'} size={14} />
          {auto ? 'Pausar ciclo' : 'Voltar ao automático'}
        </button>
      </div>
    </div>
  );
}
