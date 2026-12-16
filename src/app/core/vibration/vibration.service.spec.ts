import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { VibrationService } from './vibration.service';

type Vibrer = (motif: number[]) => boolean;

function installerVibrer(vibrer: Vibrer): void {
  Object.defineProperty(navigator, 'vibrate', { value: vibrer, configurable: true });
}

describe('VibrationService', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'vibrate');
    TestBed.resetTestingModule();
  });

  it('transmet le motif au téléphone quand il sait vibrer', () => {
    const recus: number[][] = [];
    installerVibrer((motif) => {
      recus.push(motif);
      return true;
    });
    const service = TestBed.inject(VibrationService);

    service.vibrer([80, 60, 160]);

    expect(service.disponible).toBe(true);
    expect(recus).toEqual([[80, 60, 160]]);
  });

  it('ne fait rien et ne casse rien quand le téléphone ne sait pas vibrer', () => {
    const service = TestBed.inject(VibrationService);

    expect(service.disponible).toBe(false);
    expect(() => service.vibrer([30])).not.toThrow();
  });

  it('ne casse rien quand le navigateur refuse de vibrer', () => {
    installerVibrer(() => {
      throw new Error('refusé');
    });
    const service = TestBed.inject(VibrationService);

    expect(() => service.vibrer([30])).not.toThrow();
  });
});
