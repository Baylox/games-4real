import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/reglages';
import { ConfigurationPaireComponent } from './ui/configuration/configuration-paire.component';
import { PartiePaireComponent } from './ui/partie/partie-paire.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionPaireStore } from './ui/session-paire.store';

export const ROUTES_PAIRE: Routes = [
  {
    path: '',
    providers: [SessionPaireStore],
    children: [
      {
        path: '',
        title: 'Échec et paire – Papillotes',
        component: ConfigurationPaireComponent,
      },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('echec-et-paire', SessionPaireStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie d’Échec et paire – Papillotes',
        canActivate: [partieEnCoursGuard],
        component: PartiePaireComponent,
      },
    ],
  },
];
