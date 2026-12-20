import { validerConfiguration } from '../domaine/configuration';
import { NOMBRE_DE_CHOIX, QUESTIONS_PAR_MANCHE, questionsParManche } from '../domaine/questions';
import type { Configuration, MancheJouee, QuestionPosee } from '../domaine/types';
import { VERSION_SESSION, type SessionComplice } from './types';

type Objet = Record<string, unknown>;

export function estSessionComplice(valeur: unknown): valeur is SessionComplice {
  if (!estObjet(valeur)) {
    return false;
  }
  const { version, configuration, manche, complice, questions, questionsPosees } = valeur;
  const { reponses, votes, manchesJouees, etape } = valeur;
  if (version !== VERSION_SESSION || !estConfiguration(configuration)) {
    return false;
  }
  const nombre = configuration.prenoms.length;
  if (
    !estEntier(manche) ||
    manche < 1 ||
    manche > configuration.manches ||
    !estPosition(complice, nombre) ||
    !Array.isArray(questions) ||
    !estNombreDeQuestions(questions.length, nombre) ||
    !questions.every(estQuestionPosee) ||
    !estListeDeTextes(questionsPosees) ||
    !Array.isArray(reponses) ||
    reponses.length !== nombre ||
    !reponses.every((siennes) => estListeDeChoix(siennes, questions.length)) ||
    !Array.isArray(votes) ||
    !votes.every((suspect, votant) => estSuspect(suspect, votant, nombre)) ||
    !Array.isArray(manchesJouees) ||
    !manchesJouees.every((jouee) => estMancheJouee(jouee, nombre, questions.length))
  ) {
    return false;
  }
  return estEtapeCoherente(etape, {
    nombre,
    parJoueur: questions.length,
    manche,
    manches: configuration.manches,
    reponses: reponses as number[][],
    votes: votes as number[],
    jouees: manchesJouees.length,
  });
}

interface Etat {
  readonly nombre: number;
  /** Le nombre de questions de la manche. */
  readonly parJoueur: number;
  readonly manche: number;
  readonly manches: number;
  readonly reponses: readonly (readonly number[])[];
  readonly votes: readonly number[];
  readonly jouees: number;
}

/**
 * Chaque étape suppose ce qui la précède : au quiz, les joueurs déjà passés ont répondu à toutes
 * les questions et les suivants à aucune ; au vote, autant de votes que de votants passés. Une manche
 * n'est rangée parmi les manches jouées qu'à sa révélation, et la partie ne finit qu'à la dernière.
 */
function estEtapeCoherente(valeur: unknown, etat: Etat): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  const { nombre, parJoueur, manche, manches, reponses, votes, jouees } = etat;
  const reponduJusqua = (joueur: number, enCours: number): boolean =>
    reponses.every(
      (siennes, id) => siennes.length === (id < joueur ? parJoueur : id === joueur ? enCours : 0),
    );
  const toutRepondu = reponduJusqua(nombre, 0);
  const avantRevelation = jouees === manche - 1;
  const { joueur } = valeur;
  switch (valeur['phase']) {
    case 'roles':
      return (
        estPosition(joueur, nombre) &&
        typeof valeur['vu'] === 'boolean' &&
        reponduJusqua(0, 0) &&
        votes.length === 0 &&
        avantRevelation
      );
    case 'quiz': {
      const question = valeur['question'];
      const enCours = question === null ? 0 : question;
      return (
        estPosition(joueur, nombre) &&
        (question === null || estPosition(question, parJoueur)) &&
        reponduJusqua(joueur, enCours as number) &&
        votes.length === 0 &&
        avantRevelation
      );
    }
    case 'scores':
      return toutRepondu && votes.length === 0 && avantRevelation;
    case 'vote':
      return (
        estPosition(joueur, nombre) && toutRepondu && votes.length === joueur && avantRevelation
      );
    case 'revelation':
      return toutRepondu && votes.length === nombre && jouees === manche;
    case 'fin':
      return toutRepondu && votes.length === nombre && jouees === manche && manche === manches;
    default:
      return false;
  }
}

function estConfiguration(valeur: unknown): valeur is Configuration {
  if (!estObjet(valeur) || !estListeDeTextes(valeur['prenoms'])) {
    return false;
  }
  // Les sessions enregistrées avant les familles de questions n'ont pas ce champ.
  if (valeur['familles'] !== undefined && !estListeDeTextes(valeur['familles'])) {
    return false;
  }
  try {
    validerConfiguration(valeur as unknown as Configuration);
    return true;
  } catch {
    return false;
  }
}

/**
 * 5 questions, ou 3 à partir de 7 joueurs. Une grande table peut aussi en avoir 5 : sa partie a
 * commencé avant les manches de 3 questions, et garde son nombre de questions jusqu'au bout.
 */
function estNombreDeQuestions(valeur: number, nombre: number): boolean {
  return valeur === questionsParManche(nombre) || valeur === QUESTIONS_PAR_MANCHE;
}

function estQuestionPosee(valeur: unknown): valeur is QuestionPosee {
  if (!estObjet(valeur)) {
    return false;
  }
  const { question, choix, bonne } = valeur;
  return (
    typeof question === 'string' &&
    question.trim() !== '' &&
    estListeDeTextes(choix) &&
    choix.length === NOMBRE_DE_CHOIX &&
    estPosition(bonne, NOMBRE_DE_CHOIX)
  );
}

function estMancheJouee(valeur: unknown, nombre: number, parJoueur: number): valeur is MancheJouee {
  if (!estObjet(valeur)) {
    return false;
  }
  const { complice, bonnesReponses, votes } = valeur;
  return (
    estPosition(complice, nombre) &&
    Array.isArray(bonnesReponses) &&
    bonnesReponses.length === nombre &&
    bonnesReponses.every((bonnes) => estPosition(bonnes, parJoueur + 1)) &&
    Array.isArray(votes) &&
    votes.length === nombre &&
    votes.every((suspect, votant) => estSuspect(suspect, votant, nombre))
  );
}

function estListeDeChoix(valeur: unknown, parJoueur: number): valeur is number[] {
  return (
    Array.isArray(valeur) &&
    valeur.length <= parJoueur &&
    valeur.every((choix) => estPosition(choix, NOMBRE_DE_CHOIX))
  );
}

function estSuspect(valeur: unknown, votant: number, nombre: number): boolean {
  return estPosition(valeur, nombre) && valeur !== votant;
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estListeDeTextes(valeur: unknown): valeur is string[] {
  return Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');
}

function estEntier(valeur: unknown): valeur is number {
  return Number.isInteger(valeur);
}

function estPosition(valeur: unknown, nombre: number): valeur is number {
  return estEntier(valeur) && valeur >= 0 && valeur < nombre;
}
