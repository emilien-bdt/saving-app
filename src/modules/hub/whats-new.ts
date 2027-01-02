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
    version: "1.4",
    date: "2027-01-02",
    headline: "Vos recettes, à cuisiner et à partager",
    notes: [
      {
        moduleId: "repas",
        title: "Un carnet de recettes",
        text: "Nouvel onglet Recettes : photo, temps, ingrédients, étapes. Collez une liste d'ingrédients d'un coup, et changez le nombre de personnes : les quantités suivent.",
      },
      {
        moduleId: "repas",
        title: "Filtres et favoris",
        text: "Cherchez par nom ou par ingrédient, filtrez par type, temps, difficulté ou régime, et touchez le cœur pour retrouver vos préférées.",
      },
      {
        moduleId: "repas",
        title: "De la recette au menu",
        text: "« Mettre au menu » place la recette dans la semaine et ajoute ses ingrédients aux courses. « Cuisiner » affiche une étape à la fois, en grand, avec un minuteur.",
      },
      {
        moduleId: "repas",
        title: "Partager une recette",
        text: "Une recette est visible par votre foyer. Vous pouvez la partager avec tous les membres, ou créer un lien public à envoyer à quelqu'un qui n'a pas de compte, désactivable à tout moment.",
      },
    ],
  },
  {
    version: "1.3",
    date: "2027-01-02",
    headline: "Catégories à votre main, projets, dépenses partagées",
    notes: [
      {
        moduleId: "finances",
        title: "Vos propres catégories",
        text: "Créez, renommez, changez la couleur ou l'icône, ajoutez des sous-catégories, réordonnez ou archivez vos catégories dans Paramètres. Pendant une saisie, « + Nouvelle » crée une catégorie sans quitter la fenêtre.",
      },
      {
        moduleId: "finances",
        title: "Projets",
        text: "Rangez une dépense dans un projet (« Noël 2026 », « Vacances »…), en plus de sa catégorie. L'onglet Projets donne ce que chacun a coûté, tous mois confondus, avec le détail par catégorie.",
      },
      {
        moduleId: "finances",
        title: "Ranger plusieurs opérations d'un coup",
        text: "Dans le journal, « Sélectionner » permet de choisir plusieurs opérations pour les mettre dans un projet ou changer leur catégorie, avec « Annuler ». Le journal se filtre aussi par projet.",
      },
      {
        moduleId: "finances",
        title: "Dépenses partagées",
        text: "Tout en bas d'Analyse, « Dépenses partagées » : choisissez avec qui, cochez ce que vous partagez à 50/50 (une catégorie entière ou une dépense précise) et voyez la part de l'autre depuis son dernier remboursement. Rien ne change dans vos comptes.",
      },
    ],
  },
  {
    version: "1.2",
    date: "2026-12-24",
    headline: "Accueil en porte de frigo, Finances repensées",
    notes: [
      {
        moduleId: null,
        title: "L'Accueil devient une porte de frigo",
        text: "Le menu sur une ardoise, vos tâches en post-it, vos comptes sur un petit écran et la liste de courses sur un ticket : cochez vos articles directement depuis l'Accueil. Émail en mode clair, acier brossé en mode sombre.",
      },
      {
        moduleId: null,
        title: "Un seul « + » pour tout",
        text: "Le « + » de l'Accueil ajoute une dépense, une tâche, un repas ou un article de courses, sans quitter la page.",
      },
      {
        moduleId: null,
        title: "Navigation harmonisée",
        text: "La barre de navigation prend la couleur de la partie ouverte. Réglages et Nouveautés ont le même décor que l'Accueil.",
      },
      {
        moduleId: "finances",
        title: "Mes comptes",
        text: "Une carte par bloc (courant, épargne, pockets) avec son solde et sa courbe sur 12 mois ; touchez une carte pour voir son journal juste en dessous. Nouveau style « tableau de bord », en clair comme en sombre.",
      },
      {
        moduleId: "finances",
        title: "Saisie rapide dans le journal",
        text: "Chaque jour du journal a son « + » : tapez le libellé et le montant, c'est enregistré à la bonne date, et la ligne reste ouverte pour enchaîner. « Plus… » ouvre la saisie complète.",
      },
      {
        moduleId: "finances",
        title: "À pointer",
        text: "En tête du journal, les opérations prévues du mois avec l'avancement du pointage. Cochez-les, ou sur iPhone balayez la ligne vers la droite pour la pointer.",
      },
      {
        moduleId: "finances",
        title: "Analyse",
        text: "Une page pour lire le mois : jauge de la part des revenus déjà dépensée, où part l'argent par catégorie, évolution sur 12 mois, plus gros postes.",
      },
    ],
  },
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
