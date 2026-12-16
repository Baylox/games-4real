import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { PalmaresService } from '../core/palmares/palmares.service';

/** Sans soirée archivée, il n'y a pas de palmarès : retour à l'accueil. */
export const palmaresOuvert: CanActivateFn = () =>
  inject(PalmaresService).soirees().length > 0 || inject(Router).createUrlTree(['/']);
