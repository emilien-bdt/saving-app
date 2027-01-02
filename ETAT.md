# État du site — Save

> Photo de l'avancement, mise à jour à chaque étape (dernière mise à jour : 02/01/2027, **version 1.4** : recettes).
> Les règles et décisions sont dans `CLAUDE.md` ; ce fichier dit **où on en est**.

## En bref

| | |
|---|---|
| Modules en service | **Accueil** (menu + tableau de bord), **Finances**, **To do**, **Repas** (grille, génération, plats et accompagnements, ingrédients, liste de courses, recettes) |
| Environnement | **En ligne** : https://save.emilienbourdet.fr (VPS OVH, compose principal de `/Serveur OVH - minecraft`, dossier `save` = clone git) ; mise à jour = `git pull` + `docker compose up -d --build save-migrate save-app` (voir `deploy/README.md`). Local (`npm run dev`) = tests uniquement. |
| Git | branche `main`, poussée sur GitHub (`emilien-bdt/saving-app`) ; le serveur fait `git pull` |
| Données | **Base de référence = serveur** (base locale copiée le 24/11/2026 : finances 921 transactions, To do, Repas 524 repas / 171 plats). Saisir en ligne ; ne plus restaurer la base locale sur le serveur. |
| Chantier en cours | **To do façon Microsoft To Do** (validé le 20/12/2026, étapes 23a → 23e) : 23a-23e faites (migration `20261220230000_todo_smart_lists` à appliquer, aucune donnée modifiée ; clés VAPID à ajouter pour les notifications) ; à valider sur l'iPhone. Avant : **Refonte design iOS + multi-comptes / foyers** (cadré le 24/11/2026) : design (18), photos (19), comptes / foyers (20), import Revolut (21) et BoursoBank (22) faits ; migration 22 à appliquer sur le serveur |
| Version | **1.4** (02/01/2027, `package.json`) : recettes ; nouveautés dans `src/modules/hub/whats-new.ts`. 1.3 (02/01/2027) : rassemble les PR 10 (catégories modifiables et projets) et 11 (dépenses partagées). 1.2 (24/12/2026) : PR 6 et 7 ; 1.1 (21/12/2026) : PR 1 à 4 |
| Tests | 387 tests de logique (Vitest), lint et typecheck au vert |

## Ce qui fonctionne

### Apparence
- **Style iOS uniforme sur tout le site** (étape 18) : palette clair / sombre selon l'appareil, police système, grand titre qui se réduit au défilement, cartes et listes groupées, formulaires dans une fenêtre qui monte du bas (glisser vers le bas pour fermer), tirer pour rafraîchir.
- Navigation : onglets des apps en bas sur iPhone (Accueil · Finances · To do · Repas), barre du haut sur ordinateur, pastille pleine aux couleurs de la partie ouverte ; dans un module : grand titre, ⚙︎ Paramètres, « + », pages en contrôle segmenté.
- ⚠️ Rendu à valider sur l'iPhone.

### Comptes et foyers — `/parametres`, `/admin`, `/invitation/…`
- Connexion par **email + mot de passe**, session de 30 jours. Compte migré : identifiant « admin » + ancien mot de passe, jusqu'à choisir email et mot de passe dans Réglages (bandeau d'invitation).
- **Réglages** (pastille en haut de l'Accueil) : prénom, email, mot de passe (déconnecte les autres appareils), **Mon foyer** (membres, lien d'invitation à partager, quitter), Administration (admin), déconnexion.
- **Administration** : inviter quelqu'un (lien à copier / partager), modules activés par personne (interrupteurs), lien pour changer un mot de passe, désactiver / réactiver. Ne montre ni les foyers ni les données.
- Données : Finances et To do **personnels** ; Repas, Courses et listes To do **partagées** (interrupteur « Partager avec le foyer ») **au foyer**.
- Installable sur iPhone (« Sur l'écran d'accueil »), s'ouvre sur l'Accueil (`/`).

### Accueil — `/`
- **Porte de frigo** (étape 28) : émail en clair, acier brossé en sombre ; même décor pour Réglages, Nouveautés et Administration. Grand titre « Sur le frigo » + date, « + », pastille profil (Réglages).
- Objets : **Au menu** (ardoise : ce midi, ce soir, demain soir, proposé / validé, repas prévus de la semaine), **post-it To do** (en retard et du jour d'abord, puis Ma journée ; cochables ; 3 sur iPhone, 6 sur grand écran, « Tout voir »), **Finances** (écran digital : total, tendance du mois, dépenses / prévu, « + » pour saisir), **Courses** (ticket : articles restants, cochables sur place, une ligne cochée reste barrée jusqu'au rechargement). Toucher un objet ouvre sa partie. Une partie désactivée n'a ni objet ni aimant.
- **« + »** : aimants Dépense, Tâche (dans Ma journée), Repas, Article (saisie libre + basiques), sans quitter l'Accueil.
- Mot aimanté **Nouveau dans Save x.y** tant que la personne ne l'a ni ouvert ni fermé (cookie `save_nouveautes`), puis page **Nouveautés** (`/nouveautes`, aussi dans Réglages) : changements par version et par app, sans ceux des apps désactivées pour la personne.

### Navigation
- Finances : **Mes comptes · Analyse** + ⚙︎ Paramètres, bouton **+ Saisir** sur toutes les pages.
- To do : listes à gauche (iPhone : écran des listes), **Ajouter une tâche** dans chaque liste.
- Repas : **Semaine · Plats · Recettes** + ⚙︎ Paramètres, bouton **+ Repas** (**+ Recette** dans Recettes) (les courses sont sous la semaine).

### Finances — style « Cockpit » (23/12/2026, à valider sur l'iPhone)
- Palette propre au module, claire ou sombre selon l'appareil, montants en chiffres d'instrument (`components/cockpit.css`) ; aucune donnée touchée.

### Mes comptes — `/finances`
- Navigation par mois (`?mois=AAAA-MM`), total de tous les comptes et tendance du mois.
- Une carte par bloc **Courant / Épargne / Pockets** : solde, courbe sur 12 mois, prévu fin de mois (ou évolution depuis le début du mois), détail par compte quand il y en a plusieurs. À faire défiler sur iPhone, en colonne sur ordinateur.
- Toucher une carte affiche **son journal juste dessous** (`?bloc=`), toucher un compte de la carte le sien (`?compte=`) ; « Tous les comptes » revient à tout.
- **À pointer** en tête du journal : opérations prévues du mois, avancement « n sur m pointées », impact sur le solde ; **cocher** la pastille ou **balayer la ligne vers la droite** (iPhone) pour pointer.
- **Sélectionner** : cocher plusieurs opérations (« Tout sélectionner » prend la liste filtrée, la sélection reste en changeant de mois), puis **Ranger** dans un projet ou changer leur catégorie d'un coup ; « Annuler » remet tout comme avant.
- Journal du mois par jour (vue Détaillée) ou par libellé (Groupée, choix mémorisé) ; recherche, filtres compte / catégorie / projet / statut ; toucher une ligne pour la modifier ou la supprimer ; ligne calculée **Intérêts** par compte d'épargne.
- iPhone : en défilant, les trois soldes restent en haut avec la recherche. Ordinateur large : jauge du mois et « où part l'argent » dans une troisième colonne.
- L'ancienne adresse `/finances/transactions` redirige ici.

### Analyse — `/finances/analyse` (lecture seule)
- **Jauge du mois** : part des revenus déjà dépensée (et avec le prévu), tendance réelle et prévue.
- Soldes Total / Épargne / Pockets (écart vs mois précédent, prévu), À pointer.
- « Où part l'argent » : barres par catégorie avec un repère à la moyenne des 6 mois précédents ; clic → journal filtré.
- Comptes en trois blocs (début du mois, évolution, prévu), évolution 12 mois, apports, virements internes, plus gros postes.
- Intérêts journaliers inclus dans les soldes, la tendance et les apports.

### Projets — `/finances/projets` (étape 30)
- Un **projet** réunit les dépenses d'une occasion (Noël 2026, vacances, travaux), quels que soient leur catégorie et leur mois ; une opération a au plus un projet, facultatif, en plus de sa catégorie. Les virements n'en ont pas.
- Liste : coût de chaque projet, période, répartition par catégorie ; projets terminés en dessous.
- Page d'un projet : coût (dépenses − revenus rangés dedans, prévu compris), barres par catégorie (toucher une catégorie filtre la liste), opérations par mois, **+ Dépense** (projet déjà choisi), **Depuis le journal** (cocher des opérations déjà saisies puis « Ranger »), modifier / terminer / supprimer (les opérations restent).
- Saisie : puces Projet dans le formulaire « + » et icône dans la ligne rapide ; « + Nouvelle » (catégorie) et « + Nouveau » (projet) créent sans quitter la saisie.

### Saisie rapide dans le journal
- Un **« + » sur chaque jour** du journal (vue Détaillée) ; sans filtre, **tous les jours du mois** sont listés, ceux sans opération en ligne fine pointillée (jusqu'à aujourd'hui pour le mois en cours).
- Ligne rapide : libellé (habitudes proposées dessous, un geste remplit type et catégorie), « − / + » dépense ou revenu, montant (clavier numérique du téléphone), catégorie, compte, **OK**. La ligne reste ouverte sur le jour pour enchaîner ; « Annuler » supprime la dernière ajoutée.
- « Plus… » ouvre le formulaire complet avec ce qui est déjà saisi et la date du jour touché (virement, note, statut).
- Ordinateur : tout au clavier (Entrée : montant puis ajouter, Échap : fermer, ↑ ↓ : changer de jour en gardant la saisie).

### Saisir — formulaire « + »
- iPhone : **pavé numérique** dans la fenêtre (pas de clavier du téléphone pour le montant), « Ajouter » et « Ajouter et continuer » sur le pavé ; ordinateur : champ montant classique.
- Dépense / Revenu / Virement, catégories en puces (nom court, les plus utilisées d'abord).
- Suggestions de libellés : un libellé connu pré-remplit sa catégorie habituelle.
- Aujourd'hui / Hier / date, compte, statut (pointée par défaut), note facultative.

### Importer un relevé bancaire — `/finances/import` (étapes 21 Revolut, 22 BoursoBank)
- Accès : Mes comptes › « Importer » (au-dessus du journal), ou Paramètres › « Importer un relevé bancaire ».
- **Revolut** : CSV exporté de l'app (Comptes › ⋯ › Relevé › Excel) : export des opérations (tous les produits : « Valeur actuelle », « Dépôt »…) ou relevé d'un compte d'épargne ; en-têtes français ou anglais.
- **BoursoBank** : CSV « Exporter les opérations » (séparateur « ; », tout l'historique) ; libellé = « Libellé Suggéré » quand Bourso a trouvé le commerçant ; la catégorie Bourso aide à choisir la nôtre ; compte proposé : un compte dont le nom contient « Bourso ».
- **À partir du** : date choisie dans l'aperçu ; les lignes antérieures à l'ouverture du compte dans Save sont ignorées par défaut.
- **Reprendre l'historique** (proposé quand des lignes précèdent l'ouverture du compte) : les importe aussi ; le compte est ouvert à la date de la plus ancienne opération importée et son **solde initial est recalculé** pour que son solde dans Save égale celui donné par la banque à la dernière date du relevé (colonne Solde de Revolut / BoursoBank).
- **Aperçu avant tout enregistrement** : compte choisi pour chaque produit Revolut (proposé : Compte Courant, épargne nommée dans les libellés), puis :
  - **Nouvelles** (cochées par défaut) avec catégorie proposée : habituelle d'après l'historique des libellés, sinon « devinée » (commerçants courants) ou « à vérifier » (Autres dépenses / Apports), modifiable ;
  - **Déjà saisies** : même compte, même type, même montant, à 3 jours près (même mois pour une saisie « sans jour ») → gardent libellé et catégorie, prennent la date de la banque et sont pointées (les opérations prévues par une récurrence le seront aussi) ;
  - **En attente → passées** : pointées ; **À retirer** : opérations en attente importées plus tôt que la banque ne montre plus (annulées, montant changé) ;
  - ignorées : intérêts (calculés par l'app), opérations refusées / annulées, autres devises.
- Virements internes : les deux côtés (même heure, montants opposés) ou un libellé qui nomme un autre compte deviennent **un seul virement**.
- Opérations en attente importées en « prévue », pointées au prochain import.
- Ré-import sans doublon (référence unique par ligne du relevé) ; les relevés qui se chevauchent sont reconnus.
- **Derniers imports** : « Annuler » supprime les opérations ajoutées par cet import (les saisies reconnues restent pointées).
- Fichier lu en UTF-8, sinon Windows-1252.

### Dépenses partagées — `/finances/analyse/partage`
- Dernière ligne d'Analyse, sans montant. Première ouverture : prénom et date de début, puis cases à cocher (catégorie entière ou dépense précise, recherche, enregistré à chaque appui).
- Sa moitié depuis le dernier remboursement, détail dépliable par catégorie ou libellé, « … a remboursé » (tout ou partie, date), remboursements supprimables ; prénom, date de début et arrêt du partage sous les cases.

### Paramètres — `/finances/parametres`
- **Comptes** : ajouter un compte (courant, épargne) ou un pocket, renommer, couleur, icône, archiver / désarchiver, supprimer s'il n'a jamais servi, ordre ↑↓. Un nouveau compte démarre à 0 €.
- **Intérêts journaliers** (comptes d'épargne) : historique des taux « à partir du », ajout ou suppression même dans le passé ; taux en cours affiché dans la liste.
- Lien vers l'import d'un relevé bancaire.
- **Catégories** : ajouter, renommer, couleur, icône, ranger dans une autre (un niveau), ordre ↑↓, archiver / désarchiver, supprimer si jamais utilisée. Une catégorie divisée n'est plus proposée à la saisie, sauf si elle a déjà ses propres opérations. Une catégorie de départ renommée reste reconnue par les imports (`defaultKey`).
- Déconnexion.

### To do — `/todo` (façon Microsoft To Do, étapes 23a-23d)
- **Style Post-it** (étape 24, choisi le 21/12/2026) : fond de liège, une tâche = un papier collé à la couleur de sa liste (jaune sans liste), titres à la main (Kalam), clair et sombre ; `components/postit.css`, aucune donnée touchée.
- **iPhone** : `/todo` = les listes (recherche, listes intelligentes, dossiers, mes listes, « Nouvelle liste ») ; une liste s'ouvre en plein écran avec « ‹ Listes » ; bouton **Ajouter une tâche** en bas (fenêtre qui monte, plusieurs tâches à la suite) ; toucher une tâche ouvre son détail en fenêtre ; **balayer** à droite = Ma journée, à gauche = Supprimer.
- **Ordinateur** : 3 colonnes (listes à gauche, tâches, détail à droite) ; barre « Ajouter une tâche » en haut de la liste.
- **Listes intelligentes** : Ma journée (date du jour, suggestions 💡), Important, Planifié (En retard / Aujourd'hui / Demain / Cette semaine / Plus tard), Attribuées à moi (si foyer à plusieurs), Toutes, Terminées, Tâches (sans liste). Adresses : `/todo/ma-journee`, `/important`, `/planifie`, `/attribuees`, `/toutes`, `/terminees`, `/taches`, `/todo/liste/<id>`, `/todo/recherche?q=`, détail `?tache=<id>`.
- **Ajout rapide** : titre + Échéance, Rappel, Répéter, ⭐ ; la liste ouverte donne le reste (Ma journée, Important, Planifié = aujourd'hui…).
- **Détail** (chaque changement enregistré aussitôt) : titre, ⭐, étapes (cocher, renommer, promouvoir en tâche, supprimer), Ma journée, rappel (plus tard, demain 9 h, semaine prochaine, au choix), échéance, répéter (jour, jours ouvrés, semaine, mois, an, personnalisé : tous les N + jours de la semaine), liste, attribuée à (listes partagées), note, créée / terminée le, supprimer.
- **Listes** : emoji, couleur, partage foyer, dossier ; **dossiers** repliables (personnels) ; tri par liste (personnalisé, importance, échéance, alphabétique, création, inverser) ; **glisser-déposer** par la poignée ⋮⋮ en ordre personnalisé ; Terminées repliables + « Effacer les terminées ».
- **Rappels** : notification à l'heure sur les appareils activés (« Notifications des rappels » sous les listes ; iPhone : depuis l'icône de l'écran d'accueil), au créateur et au membre attribué ; un rappel en retard de plus de 6 h n'est plus envoyé.
- Accueil : widget = Ma journée + en retard / du jour.
- ⚠️ À valider sur l'iPhone (gestes balayer et glisser testés seulement au simulateur) ; ordre des listes : pas encore de glisser-déposer (ordre de création, rangement par dossier).

### Repas — `/repas`
- **Ambiance « ardoise de bistrot »** (20/12/2026, à valider sur l'iPhone) : cadres tracés à la main colorés par plat, titres manuscrits (Caveat) ; sombre = tableau noir et craie, clair = papier crème et encre ardoise (suit l'appareil) ; propre à Repas (`components/kitchen.css` + `look.ts`), structure iOS inchangée. Corrigé au passage : la page Courses débordait en largeur sur iPhone.
- Semaine (`?semaine=AAAA-Wss`) : sur iPhone, bande des 7 jours (point orange = repas proposés) + le jour choisi (aujourd'hui par défaut), cartes Midi / Soir avec « Autre plat » / « Valider », « Valider la journée » ; sur ordinateur, les 7 jours côte à côte.
- Case : plat, reste (↺, pré-rempli avec le repas précédent) ou absent / dehors ; note facultative.
- **Générer / Regénérer** : remplit les cases vides ou proposées depuis l'historique ; ↻ sur une case pour un autre plat ; cadenas = validé, jamais touché ; « Tout valider ».
- **Photo du plat** : ajoutée depuis Plats ou depuis un repas (appareil photo ou photothèque), affichée sur la carte du repas, dans Plats et sur l'Accueil.
- Glisser-déposer par la poignée ⋮⋮ (déplacer ou échanger, le repas survolé et la destination s'affichent sous le doigt). Sur iPhone (« ⋮⋮ Déplacer ») : lâcher sur un jour de la bande = même créneau ce jour-là ; rester ½ s sur un jour l'ouvre pour lâcher sur Midi ou Soir ; la bande reste en haut pendant le geste ; l'écran passe ensuite au jour de destination.
- « + Repas » partout (date + créneau au choix).
- Widget Accueil : midi, soir, demain soir, repas prévus / validés de la semaine.
- Style iOS commun (classes du module dans `components/look.ts`) ; pastille de couleur par plat.
- **Plats** (`/repas/plats`) : recherche, filtres (à compléter, doublons probables, archivés), fusion en un geste, éditeur (nom, ingrédients pour un repas à 2 avec quantité / unité / rayon du drive, archiver, fusionner, supprimer si jamais mangé). Ingrédients pré-remplis d'après les courses des Excel (« suggéré » à valider).
- Repas = plat (facultatif) + **accompagnements** (chips, salade, concombre, feta…, liste dans Repas › Paramètres) ; la génération propose les accompagnements habituels du plat ; « Ce n'est pas un plat » dans Plats.
- **Courses** (sous la semaine, sur la même page `/repas?semaine=` ; `/repas/courses` redirige vers `/repas#courses`) : section « Courses » sous la grille (ordinateur), repliable sous le jour choisi (iPhone, ouverte par la carte Courses de l'Accueil) ; recalculée dès qu'un repas change ; liste calculée depuis les repas (1 repas + 1 par reste prévu, quantités additionnées, arrondi au conditionnement, accompagnements par repas), basiques d'un geste (liste dans Repas › Paramètres), ajout manuel, rangée par rayon du drive, cochable, quantité modifiable, « déjà au placard », lien de recherche Courses U, copier / partager ; affichage compact. Widget Accueil : articles à acheter.
- **Recettes** (`/repas/recettes`) : cartes avec photo, recherche (nom, ingrédient, auteur), filtres (favorites, mes recettes, type, temps, difficulté, régime) et tri gardés au retour d'une fiche ; fiche plein écran sur iPhone, quantités selon le nombre de personnes ; création en une fenêtre (coller une liste d'ingrédients ou d'étapes, brouillon gardé sur l'appareil) ; « Mettre au menu » (14 jours à venir, plat et ingrédients ajoutés au foyer) ; « Cuisiner » (une étape par écran, minuteur, écran allumé) ; partage avec tous les membres et / ou lien public `/recette/<jeton>` désactivable. « Voir la recette » depuis un repas de la semaine.
- Import des menus Excel : `npm run import:repas -- --replace ~/Documents/Ressources/Autres/Repas/*.xlsx` (48 fichiers → 47 semaines, 524 repas, 190 plats, 126 plats avec ingrédients suggérés) ; formats `repas-JJ-MM-AA` et `planning-menu-JJ-MM`.
- ⚠️ Rendu pas encore validé à l'écran.

### Import Excel
- `npm run import:excel -- [--dry-run] [--replace] Budget-2024.xlsm …`
- Rapport avec contrôle des soldes mois par mois ; ré-import sans doublon.

## Ce qui reste à faire (dans l'ordre)

### Chantier prioritaire — refonte design + multi-comptes (cadré et validé le 24/11/2026)
A. ~~Maquettes iPhone~~ (validées le 24/11/2026).
B. ~~**Socle design iOS (étape 18)**~~ fait le 24/11/2026, appliqué à tout le site d'un coup (y compris Repas) ; reste à valider sur l'iPhone. Plus tard : gestes balayer pour cocher / supprimer, transitions entre pages.
C. ~~**Comptes, foyers, admin**~~ (étape 20, à valider à l'écran après migration) : `User`, `Household`, invitations (admin → compte, membre → foyer), connexion email + mot de passe, page Admin (membres, modules par personne), Paramètres › Foyer (inviter, rejoindre, quitter) ; migration de mes données vers mon compte ; Repas / Courses / listes To do partagées rattachés au foyer, Finances et autres listes à la personne.
D. **Finitions par module** : ~~Finances repensé pour l'iPhone~~ (fait le 23/12/2026, style Cockpit, balayer pour pointer) ; reste : balayer pour supprimer.

### Chantier To do façon Microsoft To Do (validé le 20/12/2026)
- ~~23a. Migration additive + logique~~ : Ma journée, Important, Planifié, Attribuées à moi, Tâches, Toutes, Terminées (`domain/views.ts`), suggestions de Ma journée, tri (5 critères + inverser), répétitions (`domain/repeat.ts`).
- ~~23b-d. Écrans~~ : navigation (iPhone : écran des listes ; ordinateur : 3 colonnes), détail d'une tâche, dossiers, glisser-déposer, balayer, recherche, attribution.
- ~~23e. Rappels en notifications~~ : Web Push sans dépendance (`shared/push/web-push.ts`, RFC 8291 + VAPID), envoi chaque minute (`src/instrumentation.ts` → `todo/reminders.ts`), appareils dans `todo_push_subscription`, « Activer sur cet appareil » sous les listes. **À faire au déploiement** : `npm run push:keys` puis clés `VAPID_…` dans `save/.env`.

### Ensuite
0. **Valider à l'écran** l'Accueil et To do (Repas validé le 24/11/2026).
0 bis. **Repas** : remplir les quantités pour 2 dans Plats (les suggestions Excel n'en ont souvent pas) et les conditionnements des ingrédients ; garder les fusions de plats lors d'un réimport.
1. **Budgets** : un montant par catégorie (valable à partir d'un mois), écran Paramètres › Budgets avec proposition = moyenne 6 mois, consommé / reste / projection dans Analyse.
2. ~~**Catégories modifiables**~~ (étape 30).
3. **Récurrences** : Paramètres › Récurrences, génération des opérations prévues en début de mois (le modèle `RecurringRule` existe déjà en base).
4. **Vue annuelle** (remplace l'onglet `stats` de l'Excel).
6. Plus tard : budgets par catégorie (modèle « enveloppes », écarté pour l'instant), To do : pièces jointes, Repas : option Gemini (gratuit), envoi des invitations par email, chiffrement des données perso, quitter un foyer avec une copie.

## Limites connues

- Pas de mode hors ligne.
- Les montants négatifs ne sont pas saisissables (un remboursement = un revenu).
- Le solde initial d'un compte ne se modifie pas (choix) : on corrige par une opération ou un virement.
- Intérêts : base 365 jours (années bissextiles comprises), avant impôts ; un écart de quelques centimes avec Revolut reste possible (Revolut verse des intérêts nets de frais : les lignes « Intérêts » des relevés ne sont pas importées).
- Reprise d'historique : sur un compte d'épargne à intérêts calculés par l'app, les intérêts réels versés avant la dernière date du relevé sont absorbés dans le solde initial (écart possible ensuite). Sur l'export BoursoBank réel, le solde initial obtenu au 25/06/2021 est de −59,71 € (opérations du premier jour absentes de l'export) ; le solde au 30/10/2026 est juste.
- Import bancaire : un virement entre deux banques (Bourso → Revolut) importé des deux côtés donne une dépense et un revenu, pas un virement (à décocher d'un côté ou à corriger) ; le libellé est nettoyé (« Paiement envoyé par OPEN SAS » → « Open SAS ») mais pas renommé ; une catégorie corrigée dans le Journal sert de modèle aux imports suivants.
- Environnement de Claude : pas d'installation de paquets, ni de Vitest natif (tests lancés avec Node), ni de `prisma generate` / `next typegen` ; l'app réelle se teste sur le Mac.
- Le projet est dans `Documents` (synchronisé iCloud) : iCloud peut retirer du disque des fichiers de `.git` (« Bus error » / « Resource deadlock avoided » côté Claude). Les retélécharger avant un commit ; à terme, sortir le projet du dossier synchronisé.

## Démarrer en local

```bash
npm run db:up
npm run dev
```
Puis http://localhost:3000 — Accueil. En usage réel : https://save.emilienbourdet.fr (PWA iPhone).

## Historique des étapes

| Étape | Commit | Contenu |
|---|---|---|
| 1 | `6175d69` | Initialisation (Next.js 16, Prisma 7, Tailwind 4, Vitest) |
| 2 | `339a7d7` | Authentification, PWA iOS |
| 3 | `47b9725` | Modèle de données Finances, calcul des soldes |
| 4 | `ae7c4b3` | Import des fichiers Excel 2024-2026 |
| 5 | `c51a5b4` | Journal des transactions, saisie rapide |
| 6 | `2f18829` | Piloter (tableau de bord), navigation commune |
| 7 | `4c3830f` | Comptes : blocs Courant / Épargne / Pockets, gestion dans Paramètres |
| 8 | `ff6ff6c` | Intérêts journaliers des comptes d'épargne (taux historisés, calcul à la volée) |
| 9 | `d2fb042` | Déploiement Docker sur serveur perso (Dockerfile, compose prod, nginx, sauvegardes) |
| 10 | `010fccf` | Accueil (menu des apps + tableau de bord), navigation commune entre apps |
| 11 | `d2ff47a` | Module To do : tâches, échéances, priorité, listes |
| 12 | `401405e` | Widgets de l'Accueil : Finances et To do |
| 13 | `9812cd0` | Module Repas : grille de la semaine, validation, glisser-déposer, génération maison |
| 14 | `ba46a7d` | Import des menus Excel (`npm run import:repas`) |
| — | `9f5b2ef` | Import repas : format planning-menu, jour sur un chiffre, « (reste) » |
| 15 | `df9c2e7` | Repas : style pâte à modeler, affichage agrandi, bouton supprimer (+ `e0cb601` feuille globale `clay-`) |
| 16 | `777df49` | Plats et ingrédients : catalogue (rayon, unité, conditionnement), fusion des doublons, suggestions Excel |
| 16 bis | `de930f5` | Repas = plat + accompagnements (découpe à l'import, génération avec accompagnements habituels) |
| 17 | `46ef92a` | Liste de courses de la semaine (calculée, basiques, manuel, rayons du drive, Courses U) + `1c00831` affichage compact |
| — | `df397fc` | Mise en ligne (24/11/2026) : serveur passé en clone git, base locale restaurée sur le serveur |
| 18a | `28a9649` | Design iOS : palette clair / sombre selon l'appareil, police système, couleurs sémantiques (`positive`, `warning`, couleurs d'app) |
| 18 | `77486af` | Style iOS sur tout le site : onglets des apps, grand titre, contrôle segmenté, `Sheet` (glisser pour fermer), tirer pour rafraîchir, Accueil en cartes (Repas, To do, Finances, Courses), Repas jour par jour sur iPhone, fin du style pâte à modeler |
| — | `f8e3fbc` | Design iOS : corrections après contrôle à l'écran (débordement Piloter, boutons Repas) |
| 19 | `eef8e9e` | Photo des plats (table `repas_dish_photo`, redimensionnement navigateur, route privée versionnée) |
| 20 | `ed37a81` | Comptes et foyers : connexion par email, sessions par personne, données rattachées à la personne ou au foyer, invitations, Réglages, Administration, listes To do partagées |
| 21 | `f68309f` | Import des relevés Revolut (CSV) : aperçu, rapprochement avec les saisies, catégories proposées, virements internes, import annulable (`finances_import_batch.source`) |
| 22 | `a4dbad2` | Import des relevés BoursoBank (CSV « ; »), module `import/bank` commun, date « à partir du », lignes avant l'ouverture du compte ignorées |
| 22 bis | `3677318` | Import : « Reprendre l'historique » (ouverture du compte avancée, solde initial calé sur le solde de la banque) |
| 23a | `233287a` | To do façon Microsoft To Do : migration additive (étapes, Ma journée, rappels, répétitions, dossiers, tri, attribution) + logique testée |
| 23b-d | `4f6c994` | To do : écrans façon Microsoft To Do (listes intelligentes, détail, étapes, répétitions, dossiers, tri, glisser-déposer, balayer, recherche, attribution) |
| 23e | `3726ba1` | To do : rappels en notifications (Web Push sans dépendance, service worker, envoi chaque minute) |
| 24 | `07f774f` | To do : style Post-it (feuille `postit.css`, police Kalam, clair / sombre) |
| 25 | `da453fb` | Repas : courses sous la semaine sur la même page (repliables sur iPhone), onglet Courses retiré, `/repas/courses` redirigé |
| 26 | `33e4b2c` | Repas sur iPhone : glisser un repas vers un autre jour de la bande (ouverture du jour après ½ s, destination affichée sous le doigt) |
| 27 | `0308731` | Repas : ambiance « ardoise de bistrot » (`kitchen.css`, thème propre au module via `:root:has([data-kitchen])`, police Caveat), sans migration |
| 1.1 | — | **Version 1.1** : fusion des PR 1 à 4, page Nouveautés (`/nouveautes`, carte sur l'Accueil, ligne dans Réglages), Réglages : lignes Administration / Nouveautés sans trait parasite |
| 28 | — | Accueil « porte de frigo » (`src/modules/hub/fridge.css`, objets du registre, courses cochables, « + » commun `quickAdds`), barre de navigation harmonisée, sans migration |
| 1.2 | — | **Version 1.2** : fusion des PR 6 et 7, fenêtre « Dépense » de l'Accueil au style Cockpit, nouveautés 1.2, « Il y a 3 j » ne se coupe plus avant le « j » sur les post-it |
| 29 | — | Nouveau logo : bouée rouge et blanche sur bleu nuit (icône iPhone, onglet, app installée), à la place de l'étoile |
| 30 | — | Finances : catégories modifiables (Paramètres et pendant la saisie), projets (« Noël 2026 »), rangement de plusieurs opérations d'un coup ; migration additive `20270102000000_finances_projects` |
| 31 | — | Finances : dépenses partagées 50/50 (ligne en bas d'Analyse, cases à cocher, remboursements), migration additive `20270102010000_finances_share` |
| 1.3 | — | **Version 1.3** : fusion des PR 10 et 11 (migrations `20270102000000_finances_projects` puis `20270102010000_finances_share`, vérifiées ensemble sur une base remplie : opérations, comptes et catégories identiques), nouveautés 1.3 |
| 32 / 1.4 | — | **Version 1.4** : recettes dans Repas (liste, filtres, favoris, création, mise au menu, mode cuisine, partage entre membres et lien public), migration additive `20270102180000_repas_recipes` |
