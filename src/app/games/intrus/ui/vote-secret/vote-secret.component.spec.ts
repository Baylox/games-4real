import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import type { EtatVoteSecretAffiche, JoueurAffiche } from '../vue-partie';
import { VoteSecretComponent } from './vote-secret.component';

type EtatAffiche = Exclude<EtatVoteSecretAffiche, { readonly etape: 'discussion' }>;

const ALICE: JoueurAffiche = { id: 0, prenom: 'Alice', teinte: 'or' };
const BRUNO: JoueurAffiche = { id: 1, prenom: 'Bruno', teinte: 'griotte' };
const CHLOE: JoueurAffiche = { id: 2, prenom: 'Chloé', teinte: 'sapin' };

/** Le bulletin d'Alice, l'enquêteuse, qui n'a pas encore enquêté. */
const BULLETIN_AVANT_ENQUETE: EtatAffiche = {
  etape: 'bulletin',
  votant: ALICE,
  candidats: [BRUNO, CHLOE],
  revote: false,
  enquete: { etat: 'possible', joueurs: [BRUNO, CHLOE] },
};

function apresEnquete(cible: number): EtatAffiche {
  return {
    ...BULLETIN_AVANT_ENQUETE,
    enquete: { etat: 'faite', cible: cible === BRUNO.id ? BRUNO : CHLOE, aLeMotDesCivils: false },
  } as EtatAffiche;
}

describe('VoteSecretComponent', () => {
  let fixture: ComponentFixture<VoteSecretComponent>;
  let racine: HTMLElement;

  afterEach(() => {
    fixture?.destroy();
    racine?.remove();
    TestBed.resetTestingModule();
  });

  /** Monte le bulletin ; une enquête confirmée met l'état à jour, comme le fait la partie. */
  async function monter(etat: EtatAffiche): Promise<void> {
    fixture = TestBed.createComponent(VoteSecretComponent);
    racine = fixture.nativeElement as HTMLElement;
    document.body.appendChild(racine);
    fixture.componentRef.setInput('etat', etat);
    fixture.componentInstance.enqueter.subscribe((cible) =>
      fixture.componentRef.setInput('etat', apresEnquete(cible)),
    );
    fixture.autoDetectChanges();
    await fixture.whenStable();
  }

  function bouton(libelle: string): HTMLButtonElement {
    const trouve = Array.from(racine.querySelectorAll<HTMLButtonElement>('button')).find(
      (candidat) => candidat.textContent?.trim() === libelle,
    );
    if (trouve === undefined) {
      throw new Error(`Bouton « ${libelle} » introuvable`);
    }
    return trouve;
  }

  /** Un geste au doigt ou au clavier : le bouton a le focus quand on l'active. */
  async function toucher(cible: HTMLButtonElement): Promise<void> {
    cible.focus();
    cible.click();
    await fixture.whenStable();
  }

  function titre(): HTMLElement {
    const h1 = racine.querySelector<HTMLElement>('h1');
    if (h1 === null) {
      throw new Error('Titre introuvable');
    }
    return h1;
  }

  describe('enquête de l’enquêteur', () => {
    it('pose le focus sur le titre de la liste d’enquête après « Enquêter avant de voter »', async () => {
      await monter(BULLETIN_AVANT_ENQUETE);

      await toucher(bouton('Enquêter avant de voter'));

      expect(document.activeElement).not.toBe(document.body);
      expect(document.activeElement).toBe(titre());
      expect(titre().textContent?.trim()).toBe('Alice, sur qui enquêtes-tu\u00a0?');
    });

    it('pose le focus sur le titre du bulletin après « Revenir au vote »', async () => {
      await monter(BULLETIN_AVANT_ENQUETE);
      await toucher(bouton('Enquêter avant de voter'));

      await toucher(bouton('Revenir au vote'));

      expect(document.activeElement).not.toBe(document.body);
      expect(document.activeElement).toBe(titre());
      expect(titre().textContent?.trim()).toBe('Alice, pour qui votes-tu\u00a0?');
    });

    it('pose le focus sur la réponse de l’enquête une fois confirmée', async () => {
      await monter(BULLETIN_AVANT_ENQUETE);
      await toucher(bouton('Enquêter avant de voter'));
      const choix = Array.from(
        racine.querySelectorAll<HTMLButtonElement>('[data-testid="choix-enquete"]'),
      ).find((candidat) => candidat.textContent?.trim() === 'Bruno');
      if (choix === undefined) {
        throw new Error('Bruno introuvable');
      }
      await toucher(choix);

      await toucher(bouton('Enquêter sur Bruno'));

      const reponse = racine.querySelector<HTMLElement>('[data-testid="resultat-enquete"]');
      expect(reponse?.textContent?.trim()).toBe('Bruno n’a pas le mot des civils.');
      expect(document.activeElement).not.toBe(document.body);
      expect(document.activeElement).toBe(reponse);
    });

    it('ne vole pas le focus quand le bulletin s’ouvre sur une enquête déjà faite', async () => {
      await monter(apresEnquete(BRUNO.id));

      expect(document.activeElement).toBe(document.body);
    });
  });
});
