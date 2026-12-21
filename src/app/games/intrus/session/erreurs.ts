export type CodeErreurSession =
  | 'PHASE_INCORRECTE'
  | 'MOT_NON_VU'
  | 'REPONSE_MANQUANTE'
  | 'VOTE_INCORRECT'
  | 'PAROLE_INCORRECTE'
  | 'ENQUETE_INCORRECTE'
  | 'SESSION_INVALIDE';

export class ErreurSession extends Error {
  readonly code: CodeErreurSession;

  constructor(code: CodeErreurSession, detail?: string) {
    super(detail === undefined ? code : `${code} : ${detail}`);
    this.name = 'ErreurSession';
    this.code = code;
  }
}
