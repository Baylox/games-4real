import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { HORLOGE } from '../../../../core/horloge.token';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../../../core/toucher/toucher';
import type { MoitieAffichee } from '../vue-partie';
import { DeclarationComponent } from './declaration.component';

const ARRIVEE = 1_700_000_000_000;

const JOUEURS: readonly MoitieAffichee[] = [
  {
    id: 0,
    prenom: 'Léa',
    teinte: 'or',
    camp: 'blancs',
    affichage: '5:00',
    alerte: false,
    auTrait: false,
  },
  {
    id: 1,
    prenom: 'Bruno',
    teinte: 'sapin',
    camp: 'noirs',
    affichage: '5:00',
    alerte: false,
    auTrait: true,
  },
];

let ecoule = 0;

interface Montage {
  readonly racine: HTMLElement;
  readonly gestes: string[];
}

async function monter(): Promise<Montage> {
  TestBed.configureTestingModule({
    providers: [{ provide: HORLOGE, useValue: () => ARRIVEE + ecoule }],
  });
  const fixture = TestBed.createComponent(DeclarationComponent);
  fixture.componentRef.setInput('joueurs', JOUEURS);
  const gestes: string[] = [];
  fixture.componentInstance.gagnant.subscribe((joueur) => gestes.push(`gagnant ${joueur}`));
  fixture.componentInstance.nulle.subscribe(() => gestes.push('nulle'));
  fixture.componentInstance.annuler.subscribe(() => gestes.push('annuler'));
  await fixture.whenStable();
  return { racine: fixture.nativeElement as HTMLElement, gestes };
}

function toucher({ racine }: Montage, libelle: string): void {
  const bouton = [...racine.querySelectorAll('button')].find(
    (candidat) => candidat.textContent.replace(/\s+/g, ' ').trim() === libelle,
  );
  if (bouton === undefined) {
    throw new Error(`Pas de bouton « ${libelle} » : ${racine.textContent}`);
  }
  bouton.click();
}

describe('DeclarationComponent', () => {
  beforeEach(() => {
    ecoule = 0;
  });

  it('ignore un toucher arrivé moins de 500 ms après l’apparition de l’écran', async () => {
    const montage = await monter();
    ecoule = DELAI_ENTRE_DEUX_TOUCHERS - 1;
    toucher(montage, 'Bruno');
    toucher(montage, 'Nulle');
    toucher(montage, 'Annuler');
    expect(montage.gestes).toEqual([]);
  });

  it('déclare le vainqueur une fois le délai passé', async () => {
    const montage = await monter();
    ecoule = DELAI_ENTRE_DEUX_TOUCHERS;
    toucher(montage, 'Bruno');
    expect(montage.gestes).toEqual(['gagnant 1']);
  });

  it('déclare la nulle une fois le délai passé', async () => {
    const montage = await monter();
    ecoule = DELAI_ENTRE_DEUX_TOUCHERS;
    toucher(montage, 'Nulle');
    expect(montage.gestes).toEqual(['nulle']);
  });

  it('annule une fois le délai passé', async () => {
    const montage = await monter();
    ecoule = DELAI_ENTRE_DEUX_TOUCHERS;
    toucher(montage, 'Annuler');
    expect(montage.gestes).toEqual(['annuler']);
  });
});
