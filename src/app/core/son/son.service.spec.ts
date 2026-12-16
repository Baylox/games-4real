import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { sonDuMoment, type Son } from './sons';
import { SonService } from './son.service';

/** Ce que le faux contexte audio a fabriqué, dans l'ordre. */
interface Journal {
  contextes: number;
  reprises: number;
  oscillateurs: { type: string; frequence: number; debut: number; fin: number }[];
  bruits: { debut: number; fin: number }[];
}

function parametre(valeurs: number[] = []) {
  return {
    value: 0,
    setValueAtTime: (valeur: number) => void valeurs.push(valeur),
    linearRampToValueAtTime: (valeur: number) => void valeurs.push(valeur),
    exponentialRampToValueAtTime: (valeur: number) => void valeurs.push(valeur),
  };
}

function installerAudio(etat: 'running' | 'suspended' = 'running'): Journal {
  const journal: Journal = { contextes: 0, reprises: 0, oscillateurs: [], bruits: [] };
  const noeud = () => ({ connect: () => undefined });
  class FauxContexte {
    state = etat;
    currentTime = 10;
    sampleRate = 8_000;
    destination = {};
    constructor() {
      journal.contextes += 1;
    }
    resume(): Promise<void> {
      journal.reprises += 1;
      this.state = 'running';
      return Promise.resolve();
    }
    createOscillator() {
      const frequences: number[] = [];
      const trace = { type: 'sine', frequence: 0, debut: -1, fin: -1 };
      journal.oscillateurs.push(trace);
      return {
        ...noeud(),
        set type(valeur: string) {
          trace.type = valeur;
        },
        frequency: {
          ...parametre(frequences),
          setValueAtTime: (valeur: number) => {
            trace.frequence = valeur;
          },
        },
        start: (instant: number) => {
          trace.debut = instant;
        },
        stop: (instant: number) => {
          trace.fin = instant;
        },
      };
    }
    createGain() {
      return { ...noeud(), gain: parametre() };
    }
    createBiquadFilter() {
      return { ...noeud(), type: 'lowpass', frequency: parametre() };
    }
    createBuffer(_canaux: number, longueur: number) {
      return { getChannelData: () => new Float32Array(longueur) };
    }
    createBufferSource() {
      const trace = { debut: -1, fin: -1 };
      journal.bruits.push(trace);
      return {
        ...noeud(),
        buffer: null,
        start: (instant: number) => {
          trace.debut = instant;
        },
        stop: (instant: number) => {
          trace.fin = instant;
        },
      };
    }
  }
  Object.defineProperty(window, 'AudioContext', { value: FauxContexte, configurable: true });
  return journal;
}

const geste = (type = 'click'): void => {
  document.dispatchEvent(new Event(type, { bubbles: true }));
};

const DEUX_NOTES: Son = [
  { forme: 'triangle', frequence: 440, debutEnMs: 0, dureeEnMs: 100, volume: 0.4 },
  { forme: 'carre', frequence: 330, debutEnMs: 150, dureeEnMs: 250, volume: 0.4 },
];

describe('SonService', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, 'AudioContext');
    Reflect.deleteProperty(window, 'webkitAudioContext');
    TestBed.resetTestingModule();
  });

  it('n’ouvre pas le contexte audio et ne joue rien avant un premier geste du joueur', () => {
    const journal = installerAudio();
    const service = TestBed.inject(SonService);

    service.jouer(DEUX_NOTES);

    expect(service.disponible).toBe(true);
    expect(journal.contextes).toBe(0);
    expect(journal.oscillateurs).toEqual([]);
  });

  it('ouvre le contexte audio au premier geste, une seule fois', () => {
    for (const type of ['pointerdown', 'touchend', 'click', 'keydown']) {
      const journal = installerAudio();
      TestBed.inject(SonService);

      geste(type);
      geste(type);

      expect(journal.contextes, type).toBe(1);
      TestBed.resetTestingModule();
    }
  });

  it('joue chaque note à son heure, avec sa forme et sa hauteur', () => {
    const journal = installerAudio();
    const service = TestBed.inject(SonService);
    geste();

    service.jouer(DEUX_NOTES);

    expect(journal.oscillateurs.map(({ type, frequence }) => ({ type, frequence }))).toEqual([
      { type: 'triangle', frequence: 440 },
      { type: 'square', frequence: 330 },
    ]);
    expect(journal.oscillateurs[0].debut).toBeCloseTo(10, 5);
    expect(journal.oscillateurs[1].debut).toBeCloseTo(10.15, 5);
    expect(journal.oscillateurs[0].fin).toBeCloseTo(10.1, 5);
    expect(journal.oscillateurs[1].fin).toBeCloseTo(10.4, 5);
  });

  it('joue le souffle de l’explosion avec du bruit, pas avec une note', () => {
    const journal = installerAudio();
    const service = TestBed.inject(SonService);
    geste();
    const explosion = sonDuMoment('explosion', true);

    service.jouer(explosion ?? []);

    const bruits = (explosion ?? []).filter((note) => note.forme === 'bruit').length;
    expect(bruits).toBeGreaterThan(0);
    expect(journal.bruits).toHaveLength(bruits);
    expect(journal.oscillateurs).toHaveLength((explosion ?? []).length - bruits);
  });

  it('réveille au geste suivant un contexte audio que le navigateur a mis en pause', () => {
    const journal = installerAudio('suspended');
    TestBed.inject(SonService);

    geste();

    expect(journal.reprises).toBe(1);
  });

  it('se sert du contexte audio préfixé des anciens Safari', () => {
    const journal = installerAudio();
    const contexte = Reflect.get(window, 'AudioContext') as unknown;
    Reflect.deleteProperty(window, 'AudioContext');
    Object.defineProperty(window, 'webkitAudioContext', { value: contexte, configurable: true });
    const service = TestBed.inject(SonService);
    geste();

    service.jouer(DEUX_NOTES);

    expect(service.disponible).toBe(true);
    expect(journal.oscillateurs).toHaveLength(2);
  });

  it('ne fait rien et ne casse rien sur un appareil sans Web Audio', () => {
    const service = TestBed.inject(SonService);

    expect(service.disponible).toBe(false);
    expect(() => {
      geste();
      service.jouer(DEUX_NOTES);
    }).not.toThrow();
  });

  it('ne casse rien quand le navigateur refuse d’ouvrir le contexte audio', () => {
    Object.defineProperty(window, 'AudioContext', {
      value: class {
        constructor() {
          throw new Error('refusé');
        }
      },
      configurable: true,
    });
    const service = TestBed.inject(SonService);

    expect(() => {
      geste();
      service.jouer(DEUX_NOTES);
    }).not.toThrow();
  });

  it('n’écoute plus les gestes une fois détruit', () => {
    const journal = installerAudio();
    TestBed.inject(SonService);
    TestBed.resetTestingModule();

    geste();

    expect(journal.contextes).toBe(0);
  });
});
