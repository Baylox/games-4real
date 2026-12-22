import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import type { VoixDuNavigateur } from './voix';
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

function monter(synthese: SyntheseSimulee | undefined): VoixService {
  const fenetre =
    synthese === undefined
      ? {}
      : { speechSynthesis: synthese, SpeechSynthesisUtterance: EnonceSimule };
  const faux = { defaultView: Object.assign(new EventTarget(), fenetre) };
  TestBed.configureTestingModule({ providers: [{ provide: DOCUMENT, useValue: faux }] });
  return TestBed.inject(VoixService);
}

describe('VoixService', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('n’est pas disponible quand le navigateur ne sait pas parler, et ne casse rien', () => {
    const service = monter(undefined);
    expect(service.disponible()).toBe(false);
    service.lire(['Bonjour']);
    service.arreter();
    expect(service.enLecture()).toBe(false);
  });

  it('devient disponible quand la liste des voix arrive enfin', () => {
    const synthese = new SyntheseSimulee();
    const service = monter(synthese);
    expect(service.disponible()).toBe(false);

    synthese.voix = [FRANCAISE];
    synthese.dispatchEvent(new Event('voiceschanged'));
    expect(service.disponible()).toBe(true);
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
});
