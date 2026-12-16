import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HORLOGE_MONOTONE } from './horloge-monotone.token';

describe('HORLOGE_MONOTONE', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('lit l’horloge monotone du navigateur, que l’heure de l’appareil ne fait pas sauter', () => {
    const lecture = vi.spyOn(performance, 'now').mockReturnValue(1_234.5);

    expect(TestBed.inject(HORLOGE_MONOTONE)()).toBe(1_234.5);
    expect(lecture).toHaveBeenCalled();
  });
});
