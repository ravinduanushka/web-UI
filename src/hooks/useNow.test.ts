import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useNow } from './useNow';

describe('useNow', () => {
  afterEach(() => vi.useRealTimers());

  it('moves forward on every tick and stops after unmount', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-01T09:00:00Z'));
    const { result, unmount } = renderHook(() => useNow(1000));
    expect(result.current.toISOString()).toBe('2026-11-01T09:00:00.000Z');

    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.toISOString()).toBe('2026-11-01T09:00:01.000Z');

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
