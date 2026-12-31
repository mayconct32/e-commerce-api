import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRefreshOnVisible } from '../hooks/useRefreshOnVisible';

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  });
}

describe('useRefreshOnVisible', () => {
  afterEach(() => {
    setVisibility('visible');
    vi.restoreAllMocks();
  });

  it('atualiza uma vez ao voltar para a aba depois do intervalo mínimo', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const onVisible = vi.fn();
    const { rerender } = renderHook(
      ({ lastUpdatedAt, enabled }) =>
        useRefreshOnVisible(onVisible, lastUpdatedAt, { enabled, minIntervalMs: 30_000 }),
      { initialProps: { lastUpdatedAt: 1_000_000 - 40_000, enabled: true } },
    );

    setVisibility('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    setVisibility('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(onVisible).toHaveBeenCalledTimes(1);

    rerender({ lastUpdatedAt: 1_000_000, enabled: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(onVisible).toHaveBeenCalledTimes(1);

    rerender({ lastUpdatedAt: 1_000_000 - 45_000, enabled: false });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(onVisible).toHaveBeenCalledTimes(1);
  });

  it('remove o listener ao desmontar', () => {
    const onVisible = vi.fn();
    const { unmount } = renderHook(() =>
      useRefreshOnVisible(onVisible, null, { minIntervalMs: 0 }),
    );
    unmount();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(onVisible).not.toHaveBeenCalled();
  });
});
