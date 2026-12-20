import {
  guirlandeARejouer,
  nombreDeManches,
  papillotesParTour,
  validerConfiguration,
} from '../domaine/configuration';
import { estCouleur } from '../domaine/couleurs';
import { nombreEnLice } from '../domaine/tablee';
import type { Configuration } from '../domaine/types';
import { VERSION_SESSION, type SessionGuirlande } from './types';

type Objet = Record<string, unknown>;

/** Contrôle complet d'une session relue du stockage : une session abîmée n'est pas reprise. */
export function estSessionGuirlande(valeur: unknown): valeur is SessionGuirlande {
  if (!estObjet(valeur)) {
    return false;
  }
  const { version, configuration, manche, guirlande, enLice, joueur, rejouees, justes } = valeur;
  if (version !== VERSION_SESSION || !estConfiguration(configuration)) {
    return false;
  }
  const nombre = configuration.prenoms.length;
  const manches = nombreDeManches(configuration);
  if (
    !estEntier(manche) ||
    manche < 1 ||
    manche > manches ||
    !Array.isArray(guirlande) ||
    !guirlande.every(estCouleur) ||
    !Array.isArray(enLice) ||
    enLice.length !== nombre ||
    !enLice.every((enJeu) => typeof enJeu === 'boolean') ||
    nombreEnLice(enLice) < 1 ||
    !estPosition(joueur, nombre) ||
    !estEntier(rejouees) ||
    rejouees < 0 ||
    rejouees > guirlande.length ||
    !estListeDeComptes(justes, nombre)
  ) {
    return false;
  }
  // Absent dans une partie enregistrée avant « Deux papillotes à la fois » : aucune accrochée.
  const ajoutees = valeur['ajoutees'] ?? 0;
  if (
    !estEntier(ajoutees) ||
    ajoutees < 0 ||
    ajoutees >= papillotesParTour(configuration) ||
    (ajoutees > 0 && rejouees + ajoutees !== guirlande.length)
  ) {
    return false;
  }
  const manchesJouees = valeur['manchesJouees'];
  if (
    !Array.isArray(manchesJouees) ||
    !manchesJouees.every(
      (bilan) =>
        estObjet(bilan) &&
        estListeDeComptes(bilan['justes'], nombre) &&
        estPosition(bilan['dernier'], nombre),
    )
  ) {
    return false;
  }
  const etape = valeur['etape'];
  if (!estObjet(etape)) {
    return false;
  }
  const encore = manchesJouees.length === manche - 1;
  const deuxEnLice = nombreEnLice(enLice) >= 2;
  switch (etape['phase']) {
    case 'passage':
      return encore && deuxEnLice && enLice[joueur] && rejouees === 0 && ajoutees === 0;
    case 'jeu':
      return encore && deuxEnLice && enLice[joueur];
    case 'erreur':
      return (
        encore &&
        !enLice[joueur] &&
        ajoutees === 0 &&
        rejouees < guirlande.length &&
        etape['attendue'] === guirlandeARejouer(configuration, guirlande)[rejouees] &&
        estCouleur(etape['touchee']) &&
        etape['touchee'] !== etape['attendue']
      );
    case 'bilan':
      return (
        manchesJouees.length === manche &&
        nombreEnLice(enLice) === 1 &&
        manchesJouees[manche - 1]['dernier'] === enLice.indexOf(true)
      );
    case 'fin':
      return manche === manches && manchesJouees.length === manche;
    default:
      return false;
  }
}

function estConfiguration(valeur: unknown): valeur is Configuration {
  if (!estObjet(valeur) || !Array.isArray(valeur['prenoms'])) {
    return false;
  }
  if (!valeur['prenoms'].every((prenom) => typeof prenom === 'string')) {
    return false;
  }
  for (const option of ['deuxPapillotes', 'aRebours']) {
    if (valeur[option] !== undefined && typeof valeur[option] !== 'boolean') {
      return false;
    }
  }
  try {
    validerConfiguration(valeur as unknown as Configuration);
    return true;
  } catch {
    return false;
  }
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estEntier(valeur: unknown): valeur is number {
  return Number.isInteger(valeur);
}

function estPosition(valeur: unknown, nombre: number): valeur is number {
  return estEntier(valeur) && valeur >= 0 && valeur < nombre;
}

function estListeDeComptes(valeur: unknown, nombre: number): valeur is number[] {
  return (
    Array.isArray(valeur) &&
    valeur.length === nombre &&
    valeur.every((compte) => estEntier(compte) && compte >= 0)
  );
}
