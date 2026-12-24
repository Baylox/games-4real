import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import type { VoixDuNavigateur } from './voix';
import { fichierDeLaPhrase } from './enregistrements';
import { VoixService } from './voix.service';

class EnonceSimule extends EventTarget {
  voice: VoixDuNavigateur | null = null;
  lang = '';
  constructor(readonly text: string) {
    super();
  }
}

class SyntheseSimulee extends EventTarget {
  voix: VoixDuNavigateur[] = [];
  file: EnonceSimule[] = [];
  getVoices = (): VoixDuNavigateur[] => this.voix;
  speak = (enonce: EnonceSimule): void => void this.file.push(enonce);
  cancel = (): void => void (this.file = []);
}

const FRANCAISE: VoixDuNavigateur = { lang: 'fr-FR', localService: true, default: true };

class LecteurSimule extends EventTarget {
  static dernier: LecteurSimule | null = null;
  src = '';
  joues: string[] = [];
  constructor() {
    super();
    LecteurSimule.dernier = this;
  }
  play = (): Promise<void> => {
    this.joues.push(this.src);
    return Promise.resolve();
  };
  pause = (): void => undefined;
}

function monter(
  synthese: SyntheseSimulee | undefined,
  enregistrees: readonly string[] = [],
): VoixService {
  const fenetre =
    synthese === undefined
      ? {}
      : { speechSynthesis: synthese, SpeechSynthesisUtterance: EnonceSimule };
  const presents = new Set(enregistrees.map(fichierDeLaPhrase));
  const audio = {
    Audio: LecteurSimule,
    URL: { createObjectURL: (blob: Blob) => `blob:${blob.type}` },
    fetch: (url: string) =>
      Promise.resolve({ ok: presents.has(url), blob: () => Promise.resolve({ type: url }) }),
  };
  const faux = { defaultView: Object.assign(new EventTarget(), fenetre, audio) };
  TestBed.configureTestingModule({ providers: [{ provide: DOCUMENT, useValue: faux }] });
  return TestBed.inject(VoixService);
}

describe('VoixService', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('n’est pas disponible quand le navigateur ne sait pas parler, et ne casse rien', () => {
    const service = monter(undefined);
    expect(service.peutLire(['Un.'])).toBe(false);
    service.lire(['Bonjour']);
    service.arreter();
    expect(service.enLecture()).toBe(false);
  });

  it('devient disponible quand la liste des voix arrive enfin', () => {
    const synthese = new SyntheseSimulee();
    const service = monter(synthese);
    expect(service.peutLire(['Un.'])).toBe(false);

    synthese.voix = [FRANCAISE];
    synthese.dispatchEvent(new Event('voiceschanged'));
    expect(service.peutLire(['Un.'])).toBe(true);
  });

  it('lit chaque texte avec la voix du téléphone, puis se tait', () => {
    const synthese = new SyntheseSimulee();
    synthese.voix = [FRANCAISE];
    const service = monter(synthese);

    service.lire(['Un.', 'Deux.']);
    expect(synthese.file.map((enonce) => enonce.text)).toEqual(['Un.', 'Deux.']);
    expect(synthese.file.every((enonce) => enonce.voice === FRANCAISE)).toBe(true);
    expect(service.enLecture()).toBe(true);

    synthese.file[0].dispatchEvent(new Event('end'));
    expect(service.enLecture()).toBe(true);
    synthese.file[1].dispatchEvent(new Event('end'));
    expect(service.enLecture()).toBe(false);
  });

  it('s’arrête quand on le demande, sans se laisser troubler par la lecture interrompue', () => {
    const synthese = new SyntheseSimulee();
    synthese.voix = [FRANCAISE];
    const service = monter(synthese);
    service.lire(['Un.']);
    const [premier] = synthese.file;

    service.arreter();
    expect(synthese.file).toEqual([]);
    expect(service.enLecture()).toBe(false);

    service.lire(['Deux.']);
    premier.dispatchEvent(new Event('error'));
    expect(service.enLecture()).toBe(true);
  });

  describe('règles enregistrées', () => {
    const UN = `blob:${fichierDeLaPhrase('Un.')}`;
    const DEUX = `blob:${fichierDeLaPhrase('Deux.')}`;

    it('se lisent sans voix sur le téléphone, une phrase après l’autre', async () => {
      const service = monter(undefined, ['Un.', 'Deux.']);
      expect(service.peutLire(['Un.', 'Deux.'])).toBe(false);
      await service.preparer(['Un.', 'Deux.']);
      expect(service.estEnregistre(['Un.', 'Deux.'])).toBe(true);
      expect(service.peutLire(['Un.', 'Deux.'])).toBe(true);

      service.lire(['Un.', 'Deux.']);
      const lecteur = LecteurSimule.dernier!;
      expect(lecteur.joues).toEqual([UN]);
      lecteur.dispatchEvent(new Event('ended'));
      expect(lecteur.joues).toEqual([UN, DEUX]);
      expect(service.enLecture()).toBe(true);
      lecteur.dispatchEvent(new Event('ended'));
      expect(service.enLecture()).toBe(false);
    });

    it('passent avant la voix du téléphone', async () => {
      const synthese = new SyntheseSimulee();
      synthese.voix = [FRANCAISE];
      const service = monter(synthese, ['Un.']);
      await service.preparer(['Un.']);
      service.lire(['Un.']);
      expect(synthese.file).toEqual([]);
    });

    it('laissent la place à la voix du téléphone s’il en manque une', async () => {
      const synthese = new SyntheseSimulee();
      synthese.voix = [FRANCAISE];
      const service = monter(synthese, ['Un.']);
      await service.preparer(['Un.', 'Deux.']);
      expect(service.estEnregistre(['Un.', 'Deux.'])).toBe(false);
      service.lire(['Un.', 'Deux.']);
      expect(synthese.file.map((enonce) => enonce.text)).toEqual(['Un.', 'Deux.']);
    });

    it('se taisent quand on le demande', async () => {
      const service = monter(undefined, ['Un.', 'Deux.']);
      await service.preparer(['Un.', 'Deux.']);
      service.lire(['Un.', 'Deux.']);
      const lecteur = LecteurSimule.dernier!;
      service.arreter();
      lecteur.dispatchEvent(new Event('ended'));
      expect(lecteur.joues).toEqual([UN]);
      expect(service.enLecture()).toBe(false);
    });
  });
});
