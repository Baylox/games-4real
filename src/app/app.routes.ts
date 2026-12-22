import type { Routes } from '@angular/router';
import { AccueilComponent } from './accueil/accueil.component';
import { JEUX_DISPONIBLES } from './games/registre';
import { palmaresOuvert } from './palmares/palmares.garde';
import { podiumOuvert } from './podium/podium.garde';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'La Veillée',
    // Importé directement : page d’arrivée de presque toutes les visites, elle
    // s’affiche dès que main est chargé, sans attendre un autre morceau.
    component: AccueilComponent,
  },
  {
    path: 'joueurs',
    title: 'Joueurs – La Veillée',
    loadComponent: () => import('./joueurs/joueurs.component').then((m) => m.JoueursComponent),
  },
  {
    path: 'soiree',
    title: 'Le classement de la soirée – La Veillée',
    loadComponent: () => import('./soiree/soiree.component').then((m) => m.SoireeComponent),
  },
  {
    path: 'podium',
    title: 'Le podium – La Veillée',
    canActivate: [podiumOuvert],
    loadComponent: () => import('./podium/podium.component').then((m) => m.PodiumComponent),
  },
  {
    path: 'palmares',
    title: 'Le palmarès – La Veillée',
    canActivate: [palmaresOuvert],
    loadComponent: () => import('./palmares/palmares.component').then((m) => m.PalmaresComponent),
  },
  ...JEUX_DISPONIBLES.map((jeu) => ({ path: jeu.id, loadChildren: jeu.routes })),
  // Le complice, un quiz, a laissé sa place aux Complices : un favori ou un onglet resté ouvert y mène.
  { path: 'le-complice', children: [{ path: '**', redirectTo: '/les-complices' }] },
  { path: '**', redirectTo: '' },
];
