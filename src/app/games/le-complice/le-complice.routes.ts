import type { Routes } from '@angular/router';
import { ConfigurationCompliceComponent } from './ui/configuration/configuration-complice.component';
import { PartieCompliceComponent } from './ui/partie/partie-complice.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionCompliceStore } from './ui/session-complice.store';

export const ROUTES_COMPLICE: Routes = [
  {
    path: '',
    providers: [SessionCompliceStore],
    children: [
      { path: '', title: 'Le complice – Papillotes', component: ConfigurationCompliceComponent },
      {
        path: 'partie',
        title: 'Partie du Complice – Papillotes',
        canActivate: [partieEnCoursGuard],
        component: PartieCompliceComponent,
      },
    ],
  },
];
