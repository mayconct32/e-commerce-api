import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { MusicPlayer } from '../components/music/MusicPlayer';
import { BiomeExplorer } from '../components/world/BiomeExplorer';
import { MusicProvider, SOUNDTRACK } from '../music/MusicContext';
import { WorldProvider } from '../world/WorldContext';

function mockMediaPlayback() {
  const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    this.dispatchEvent(new Event('play'));
    return Promise.resolve();
  });
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    this.dispatchEvent(new Event('pause'));
  });
  return { play, pause, load };
}

describe('trilha sonora de Terraria', () => {
  it('inicia na primeira interação sem baixar áudio no carregamento, e não reinicia após parar', async () => {
    const { play, pause, load } = mockMediaPlayback();
    const { container } = render(
      <MusicProvider>
        <MusicPlayer />
      </MusicProvider>,
    );
    const audio = container.querySelector('audio')!;

    expect(SOUNDTRACK).toHaveLength(11);
    expect(play).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
    expect(audio).toHaveAttribute('preload', 'none');
    expect(audio.getAttribute('src')).toBe('/terraria/audio/journeys-beginning.ogg');
    expect(screen.getByRole('button', { name: 'Tocar música' })).toBeInTheDocument();
    expect(screen.getByText('O Início da Jornada')).toBeInTheDocument();

    fireEvent.pointerDown(document.body);
    expect(play).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Parar música' })).toBeInTheDocument();
    expect(container.querySelectorAll('.music-player__eq span')).toHaveLength(4);

    await userEvent.click(screen.getByRole('button', { name: 'Parar música' }));
    expect(pause).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Tocar música' })).toBeInTheDocument();
    expect(container.querySelector('.music-player__eq')).toBeNull();

    fireEvent.pointerDown(document.body);
    expect(play).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'Tocar música' }));
    expect(play).toHaveBeenCalledTimes(2);
    expect(await screen.findByRole('button', { name: 'Parar música' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Silenciar' }));
    expect(screen.getByRole('button', { name: 'Reativar som' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(audio.muted).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Reativar som' }));
    expect(audio.muted).toBe(false);

    const volume = screen.getByRole('slider', { name: 'Volume da trilha sonora' });
    fireEvent.change(volume, { target: { value: '0.25' } });
    expect((volume as HTMLInputElement).value).toBe('0.25');
    expect(audio.volume).toBeCloseTo(0.25);
  });

  it('tenta de novo na interação seguinte quando o navegador bloqueia o áudio', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    let blocked = true;
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      if (blocked) {
        return Promise.reject(new DOMException('Reprodução bloqueada', 'NotAllowedError'));
      }
      this.dispatchEvent(new Event('play'));
      return Promise.resolve();
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      this.dispatchEvent(new Event('pause'));
    });

    render(
      <MusicProvider>
        <MusicPlayer />
      </MusicProvider>,
    );

    expect(play).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Tocar música' })).toBeInTheDocument();

    fireEvent.pointerDown(document.body);
    expect(play).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Tocar música' })).toBeInTheDocument();

    blocked = false;
    fireEvent.pointerDown(document.body);
    expect(play).toHaveBeenCalledTimes(2);
    expect(await screen.findByRole('button', { name: 'Parar música' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Parar música' }));
    fireEvent.keyDown(document.body, { key: 'Tab' });
    expect(play).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Tocar música' })).toBeInTheDocument();
  });

  it('troca o tema do bioma apenas enquanto a música está ativa', async () => {
    const { play } = mockMediaPlayback();
    render(
      <MemoryRouter>
        <WorldProvider initialHour={9.5} initialAuto={false}>
          <MusicProvider>
            <BiomeExplorer products={[]} />
            <MusicPlayer />
          </MusicProvider>
        </WorldProvider>
      </MemoryRouter>,
    );
    const audio = document.querySelector('audio')!;

    expect(play).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Tocar música' }));
    expect(play).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Parar música' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Deserto/i }));
    expect(audio.getAttribute('src')).toBe('/terraria/audio/desert.ogg');
    expect(play).toHaveBeenCalledTimes(2);

    await userEvent.click(screen.getByRole('button', { name: /Selva/i }));
    expect(audio.getAttribute('src')).toBe('/terraria/audio/jungle.ogg');
    expect(play).toHaveBeenCalledTimes(3);

    await userEvent.click(screen.getByRole('button', { name: 'Parar música' }));
    const callsAfterStop = play.mock.calls.length;
    await userEvent.click(screen.getByRole('button', { name: /Corrupção/i }));
    expect(audio.getAttribute('src')).toBe('/terraria/audio/jungle.ogg');
    expect(play).toHaveBeenCalledTimes(callsAfterStop);
  });
});
