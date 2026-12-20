/**
 * "Nouveautés": what changed in each version, shown on the Accueil (once per version)
 * and on /nouveautes. Add a release at the top when shipping a new version.
 */
export type ReleaseNote = {
  /** Module the change belongs to (hidden when the module is disabled for the person); null = whole site. */
  moduleId: string | null;
  title: string;
  text: string;
};

export type Release = {
  version: string;
  /** Calendar date, AAAA-MM-JJ. */
  date: string;
  /** One line for the Accueil card. */
  headline: string;
  notes: readonly ReleaseNote[];
};

export const releases: readonly Release[] = [
  {
    version: "1.1",
    date: "2026-12-21",
    headline: "To do repensée, courses sous les repas",
    notes: [
      {
        moduleId: "todo",
        title: "Une To do toute neuve",
        text: "Listes intelligentes : Ma journée (repart de zéro chaque matin, avec des suggestions), Important, Planifié, Attribuées à moi, Toutes et Terminées. Vos tâches et vos listes sont toutes là ; les anciennes tâches prioritaires sont dans Important.",
      },
      {
        moduleId: "todo",
        title: "Des tâches plus complètes",
        text: "Étapes à cocher, rappel, répétition (chaque jour, jours ouvrés, chaque semaine, mois ou an), membre du foyer attribué, note. Cocher une tâche répétée crée la suivante.",
      },
      {
        moduleId: "todo",
        title: "Listes rangées à votre façon",
        text: "Emoji, dossiers, tri au choix (importance, échéance, nom…) et glisser-déposer. Sur iPhone : balayez une tâche vers la droite pour l'ajouter à Ma journée, vers la gauche pour la supprimer. Recherche dans les titres, notes et étapes.",
      },
      {
        moduleId: "todo",
        title: "Rappels en notification",
        text: "To do › « Activer sur cet appareil » pour recevoir les rappels. Sur iPhone, ouvrez d'abord Save depuis son icône sur l'écran d'accueil.",
      },
      {
        moduleId: "todo",
        title: "Style Post-it",
        text: "Chaque tâche est un papier collé, à la couleur de sa liste, sur un fond de liège.",
      },
      {
        moduleId: "repas",
        title: "Les courses sous les repas",
        text: "La liste de courses de la semaine est maintenant sur la même page que les repas (repliable sur iPhone). L'onglet Courses disparaît, la carte Courses de l'Accueil y mène directement.",
      },
      {
        moduleId: "repas",
        title: "Déplacer un repas sur iPhone",
        text: "Attrapez « Déplacer » sur un repas et lâchez-le sur un autre jour de la bande. Restez une demi-seconde sur un jour pour choisir midi ou soir.",
      },
      {
        moduleId: "repas",
        title: "Ambiance ardoise de bistrot",
        text: "Repas s'habille en ardoise : tableau noir et craie en mode sombre, papier crème en mode clair.",
      },
    ],
  },
];

export const latestVersion = releases[0]?.version ?? "";

/** Cookie holding the last version whose news the person has seen or dismissed. */
export const WHATS_NEW_COOKIE = "save_nouveautes";

/** Releases with only the notes of the modules the person can use; empty releases dropped. */
export function releasesFor(disabledModules: readonly string[]): Release[] {
  return releases
    .map((release) => ({ ...release, notes: release.notes.filter((note) => note.moduleId === null || !disabledModules.includes(note.moduleId)) }))
    .filter((release) => release.notes.length > 0);
}
