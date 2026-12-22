export const CLE_SESSION_COMPLICES = 'les-complices:session';
/** Les alibis et les questions déjà passés sur l'appareil, pour ne pas les revoir trop tôt. */
export const CLE_DEJA_VUS_COMPLICES = 'les-complices:deja-vus';
/** Ce qu'avait laissé sur l'appareil Le complice, le quiz que ce jeu remplace. */
export const CLES_DE_L_ANCIEN_QUIZ = [
  'le-complice:session',
  'le-complice:reglages',
  'le-complice:questions-posees',
  'le-complice:familles-ecartees',
] as const;
