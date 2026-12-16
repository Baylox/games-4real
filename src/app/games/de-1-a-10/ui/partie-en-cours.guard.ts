import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionDe1A10Store } from './session-de-1-a-10.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionDe1A10Store).enCours() || inject(Router).createUrlTree(['/de-1-a-10']);
