# TPF Recyclage - Changelog Version 2

Objectif de cette version : passer du prototype a un logiciel testable
quotidiennement par les operateurs de la bascule, sans casser les fonctionnalites
existantes.

## Correctif : ecran d'erreur generique au demarrage

Cause racine identifiee et corrigee : le middleware (execute sur chaque requete)
construisait un client Supabase avec `process.env.NEXT_PUBLIC_SUPABASE_URL!` sans
verification - si cette variable etait absente ou invalide au moment du build (elle
est figee au build, pas lue a l'execution), la construction de l'URL levait une
exception qui plantait le middleware sur **toutes** les routes, y compris `/login`.
Corrections apportees :

- `src/lib/supabase/env.ts` : validation centralisee des variables d'environnement
  Supabase, avec message d'erreur explicite listant ce qui manque.
- Le middleware ne peut plus planter : configuration invalide -> redirection vers une
  nouvelle page `/config-error` qui diagnostique precisement le probleme ; erreur
  reseau/auth inattendue -> loguee et requete laissee passer (les pages protegees
  restent malgre tout securisees via la verification de session au niveau du layout).
- `src/app/page.tsx` manquait `export const dynamic = "force-dynamic"` (present sur
  toutes les autres pages) : sans variables d'environnement, Next.js tentait de
  prerendre cette page au build et faisait echouer le build entier - corrige.
- Ajout d'ecrans d'erreur applicatifs (`error.tsx`, `global-error.tsx`,
  `not-found.tsx`) affichant le detail technique (message, reference) au lieu d'un
  plantage silencieux.
- Ajout d'une bannière d'erreur sur les pages Tableau de bord, Bons de pesee,
  Production et Stocks : toute erreur de requete Supabase (table absente, RLS
  bloquante) est desormais affichee clairement, avec le detail correspondant dans les
  logs serveur.
- `getCurrentUserAndProfile` logue desormais explicitement les erreurs
  d'authentification et de lecture du profil (table manquante, RLS, profil absent).
- Verifie en conditions reelles : build et demarrage du serveur de production sans
  aucune variable d'environnement Supabase definie - toutes les routes redirigent
  proprement vers `/config-error` au lieu de planter (aucune ne renvoie plus une
  erreur 500 generique).

## Tableau de bord temps reel

- Filtres de periode : Aujourd'hui, Hier, Cette semaine, Ce mois, Cette annee,
  Personnalise (plage de dates).
- Nouveaux indicateurs : nombre de camions distincts sur la periode (total, TPF,
  exterieurs), nombre de clients actifs, stock theorique total.
- "Resume du jour" : synthese lisible en moins de 30 secondes (entrees, sorties,
  production, camions, clients, produit et client du jour, machines actives),
  affichee en tete du tableau de bord et reprise sur la page Rapports.
- Panneau d'alertes visible directement sur le tableau de bord et sur la page Stocks.
- Graphiques d'evolution sur 30 jours : ventes, production, entrees, stock total
  (reconstruit a partir de l'historique des mouvements).

## Module Production

- Nouveaux champs par declaration : nombre d'arrets, temps d'arret (minutes), cause de
  l'arret.
- Calcul automatique de la disponibilite machine = (heures travaillees - temps
  d'arret) / heures travaillees.
- Cartes machine mises a jour avec disponibilite, nombre d'arrets et minutes d'arret
  cumulees.
- Suppression d'une declaration de production (roles admin), avec correction
  automatique du stock associe.

## Alertes automatiques

Nouveau systeme d'alertes, calcule a la volee (pas de tache planifiee necessaire) et
affiche sur le tableau de bord et la page Stocks :

- Stock faible / produit bientot en rupture / rupture de stock, a partir des seuils
  `min_stock_kg` / `max_stock_kg` definis par produit.
- Machine arretee longtemps (seuil configurable, 60 minutes par defaut).
- Production ou rendement anormalement faibles par rapport a la moyenne recente de la
  machine (fenetre glissante de 90 jours).

## Stocks

- Cartes de stock repensees : barre de progression coloree (vert / orange / rouge)
  selon les seuils min/max, affichage du stock minimum/maximum et de la date de
  derniere mise a jour.
- Formulaire dedie pour definir les seuils min/max par produit.
- L'historique des corrections et des mouvements est conserve tel quel.

## Bons de pesee

- **Modification** d'un bon existant (`/tickets/[id]/edit`), avec recalcul automatique
  du mouvement de stock associe (le poids net, le produit ou l'operation peuvent
  changer sans desynchroniser le stock theorique).
- **Suppression** d'un bon (roles admin), avec reversion automatique du stock.
- Ces deux operations reposent sur deux nouveaux triggers SQL
  (`adjust_stock_movement_update`, `reverse_stock_movement`) qui maintiennent
  `stock_levels.current_stock_kg` coherent avec `stock_movements` en toutes
  circonstances.
- Confirmation obligatoire avant toute suppression (bon ou production), pour eviter
  les pertes de donnees accidentelles sur le terrain.

## Preparation IA (scan de bon)

- Nouvelle page `/tickets/scan` : workflow visuel Photo -> Lecture IA ->
  Pre-remplissage -> Validation -> Enregistrement, avec previsualisation de la photo.
- L'OCR n'est pas implemente : le bouton "Analyser" est desactive et redirige
  l'utilisateur vers la saisie manuelle. L'architecture (champ `source` sur les bons)
  est deja prete pour brancher un moteur de lecture plus tard.

## Import (architecture)

- Nouvelle page `/import` presentant les 3 modes prevus (CSV, Excel, connexion
  terminal) avec le detail des etapes prevues pour chacun. Aucun mode n'est encore
  fonctionnel : la saisie manuelle reste le seul mode actif.

## Historique

- Nouvelle page `/historique` : production, ventes et entrees par mois (12 derniers
  mois) et comparaison entre annees.

## Design

- Mode sombre complet (bascule dans la barre laterale, preference memorisee, sans
  effet de clignotement au chargement).
- Icones ajoutees dans la navigation et les cartes KPI.
- Animations discretes (apparition en fondu des cartes et du panneau d'alertes).
- Palette et composants existants conserves (bleu fonce, gris, blanc, vert de
  validation).

## Base de donnees

- `supabase/schema.sql` mis a jour (schema complet, a executer directement sur une
  nouvelle base).
- `supabase/migrations/0002_v2.sql` ajoute pour les bases V1 existantes : seuils de
  stock sur `products`, champs d'arret machine sur `production_logs`, triggers de
  correction/reversion du stock, politique RLS de suppression sur `stock_movements`.
- `supabase/seed.sql` : jeu de donnees fictif simulant une journee complete
  d'exploitation (clients, camions, bons, production, correction de stock),
  idempotent (rejouable sans dupliquer les donnees).

## Verification effectuee avant livraison

- `npm run build`, `tsc --noEmit` et `eslint` passent sans erreur.
- Nouveaux tests unitaires (`npm test`, 19 tests) sur les fonctions de calcul :
  poids net, periodes, separation TPF/exterieur, rendement et disponibilite machine,
  formule de stock, seuils d'alerte, synthese du jour, reconstruction de l'historique
  de stock.
- `schema.sql`, `migrations/0002_v2.sql` et `seed.sql` executes et valides sur une
  instance Postgres locale reelle (pas seulement relus) : creation des tables/
  triggers/politiques, insertion des donnees de demonstration, verification des
  triggers de correction et de reversion du stock lors de la modification/suppression
  d'un bon, et verification des fonctions de roles (`is_write_role`, `is_admin_role`)
  pour les 4 roles.
- `npm audit` : aucune vulnerabilite critique/haute sur les dependances d'execution
  propres a l'application (voir README, section Securite des dependances).

## Non couvert par cette version (roadmap)

- Import CSV/Excel fonctionnel et connexion automatique au terminal de pesee.
- Lecture IA/OCR reelle des bons papier.
- Edition des declarations de production (seule la suppression est disponible).
- Tests end-to-end automatises sur une interface Supabase reelle (necessitent un
  projet Supabase provisionne ; la procedure de test manuel avec `seed.sql` est
  fournie dans le README).
