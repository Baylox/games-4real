import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { desPointsSontMarques } from '../core/scores/scores';
import { ScoresService } from '../core/scores/scores.service';

/** Sans aucun point marqué, il n'y a pas de podium : retour à l'accueil. */
export const podiumOuvert: CanActivateFn = () =>
  desPointsSontMarques(inject(ScoresService).scores()) || inject(Router).createUrlTree(['/']);
