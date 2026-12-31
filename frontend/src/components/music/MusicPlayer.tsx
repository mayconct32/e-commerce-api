import { useMusic } from '../../music/MusicContext';
import { Icon } from '../ui/Icon';

export function MusicPlayer() {
  const { track, isPlaying, muted, volume, play, stop, toggleMuted, setVolume } = useMusic();

  return (
    <aside className="music-player" aria-label="Trilha sonora de Terraria">
      <div className="music-player__bar">
        <button
          type="button"
          className={`music-player__btn music-player__btn--primary${!isPlaying ? ' is-call' : ''}`}
          aria-label={isPlaying ? 'Parar música' : 'Tocar música'}
          onClick={isPlaying ? stop : play}
        >
          <Icon name={isPlaying ? 'stop' : 'play'} size={16} />
          <span>{isPlaying ? 'Parar' : 'Tocar'}</span>
        </button>

        <div className="music-player__now">
          {isPlaying && (
            <span className="music-player__eq" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
          )}
          <strong>{track.title}</strong>
        </div>

        <button
          type="button"
          className="music-player__btn"
          aria-label={muted ? 'Reativar som' : 'Silenciar'}
          aria-pressed={muted}
          onClick={toggleMuted}
        >
          <Icon name={muted ? 'mute' : 'volume'} size={16} />
        </button>

        <label className="music-player__volume">
          <span className="sr-only">Volume da trilha sonora</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            aria-label="Volume da trilha sonora"
            onChange={(event) => setVolume(Number(event.target.value))}
          />
        </label>
      </div>
    </aside>
  );
}
