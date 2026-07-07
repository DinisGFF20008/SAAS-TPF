# TPF Recyclage

Plateforme SaaS de gestion pour un site de recyclage BTP (pont-bascule, concasseur,
cribleur, camions TPF et clients exterieurs), construite avec Next.js (App Router),
TypeScript, Tailwind CSS et Supabase (base de donnees + authentification).

**Version 2** : cette version est concue pour un test en conditions reelles sur site
(operateurs bascule au quotidien). Voir [`CHANGELOG_V2.md`](./CHANGELOG_V2.md) pour le
detail des evolutions par rapport au MVP initial, et la section
[Procedure de test](#procedure-de-test-donnees-fictives) pour simuler une journee
complete avant la mise en service.

Le logiciel ne remplace pas le terminal de pesee existant (Arpege Master K / IDE 500).
Il fonctionne en 3 modes :

1. **Saisie manuelle** des bons de pesee (disponible dans ce MVP).
2. **Import CSV/Excel** (a implementer dans une prochaine iteration - le champ
   `weighbridge_tickets.source` prevoit deja la valeur `import`).
3. **Connexion automatique** au terminal de pesee (a implementer plus tard - le champ
   `source` prevoit deja la valeur `automatique`).

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS (mode clair + mode sombre)
- Supabase (Postgres + Auth + RLS)
- Recharts (graphiques et tendances)
- jsPDF / jsPDF-AutoTable (export PDF)
- ExcelJS (export Excel)
- Node test runner (`node --test`) pour les tests unitaires des calculs metier

## Mise en route

### 1. Creer le projet Supabase

1. Creer un projet sur [supabase.com](https://supabase.com).
2. Dans **SQL Editor**, executer le contenu de [`supabase/schema.sql`](./supabase/schema.sql)
   (schema complet, a jour de la V2). Ce script cree :
   - les tables : `profiles`, `clients`, `products` (avec seuils `min_stock_kg` /
     `max_stock_kg`), `trucks`, `weighbridge_tickets`, `production_logs` (avec suivi des
     arrets machine), `stock_levels`, `stock_movements`, `reports` ;
   - les triggers de calcul automatique (poids net, heures travaillees, mise a jour du
     stock theorique a chaque mouvement, y compris lors de la modification ou de la
     suppression d'un mouvement) ;
   - les politiques RLS (lecture pour tout utilisateur authentifie, ecriture reservee
     aux roles `admin`, `responsable_site`, `operateur_bascule`, suppression reservee
     a `admin` / `responsable_site`) ;
   - un trigger qui cree automatiquement un `profile` (role `lecture_seule` par defaut)
     a la creation d'un utilisateur Supabase Auth ;
   - quelques produits de demarrage.
3. **Si vous avez deja une base V1** (avant l'introduction des seuils de stock et du
   suivi des arrets machine), executez plutot
   [`supabase/migrations/0002_v2.sql`](./supabase/migrations/0002_v2.sql) : il applique
   uniquement les changements incrementaux (colonnes ajoutees, nouveaux triggers/
   politiques) et peut etre rejoue sans erreur.
4. Dans **Project Settings > API**, recuperer `Project URL` et `anon public key`.

### 2. Configurer les variables d'environnement

```bash
cp .env.example .env.local
```

Renseigner `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

### 3. Installer et lancer

```bash
npm install
npm run dev
```

L'application est disponible sur http://localhost:3000.

### 4. Creer le premier utilisateur administrateur

1. Dans le dashboard Supabase, **Authentication > Users > Add user**, creer un compte
   (email + mot de passe).
2. Le trigger `handle_new_user` cree automatiquement une ligne dans `profiles` avec le
   role `lecture_seule`.
3. Dans **Table Editor > profiles**, passer manuellement le role de ce premier compte a
   `admin` (les mises a jour suivantes de roles peuvent se faire depuis la page
   **Parametres** de l'application).

## Roles

| Role                | Droits |
|---------------------|--------|
| `admin`              | Tous les droits, y compris gestion des utilisateurs et suppression |
| `responsable_site`   | Creation/modification sur toutes les donnees metier, pas de gestion utilisateurs |
| `operateur_bascule`  | Creation/modification des bons de pesee et de la production |
| `lecture_seule`      | Consultation uniquement (tableau de bord, rapports, listes) |

## Pages

- `/login` - Connexion
- `/dashboard` - Tableau de bord temps reel : filtres (aujourd'hui / hier / semaine /
  mois / annee / personnalise), resume du jour, alertes, tendances 30 jours (ventes,
  production, entrees, stocks), repartition TPF/exterieur, meilleurs clients/produits
- `/tickets` - Bons de pesee (liste filtrable, modification et suppression selon le role)
- `/tickets/new` - Ajouter un bon (saisie manuelle, calcul auto du poids net)
- `/tickets/[id]/edit` - Modifier un bon existant (stock recalcule automatiquement)
- `/tickets/scan` - Scanner un bon (interface preparee pour la future lecture IA/OCR,
  non fonctionnelle - la saisie manuelle reste active)
- `/production` - Declaration et suivi de la production journaliere, arrets machine,
  disponibilite et rendement
- `/stocks` - Cartes de stock avec seuils min/max et barre de progression, corrections
  d'inventaire, historique des mouvements
- `/clients` - Gestion des clients exterieurs
- `/trucks` - Gestion de la flotte de camions (TPF et exterieurs suivis)
- `/import` - Architecture prevue pour l'import CSV/Excel et la connexion terminal
  (non fonctionnel, cf. roadmap)
- `/reports` - Resume du jour + exports PDF/Excel (bons, camions TPF, clients
  exterieurs, par client, par produit, production machine)
- `/historique` - Comparaisons mensuelles et annuelles (production, ventes, entrees)
- `/settings` - Gestion des roles utilisateurs et des produits (admin uniquement)

## Logo TPF

Un logo placeholder reprenant les codes couleur de TPF (bleu fonce, gris, blanc) est
fourni dans `public/logo-tpf.svg` et utilise sur la page de connexion, la sidebar, le
tableau de bord et les exports PDF/Excel via le composant `src/components/logo.tsx`.
**Remplacez ce fichier par le logo officiel TPF** (meme nom de fichier, format SVG ou
PNG en adaptant l'extension dans `logo.tsx`) pour qu'il soit repercute automatiquement
partout dans l'application.

## Calculs automatiques

Voir `src/lib/calculations.ts` :

- poids net = poids brut - tare (si non saisi) ;
- separation tonnage / passages camions TPF vs exterieurs ;
- ventes par jour / semaine / mois / annee / produit / client, tonnage moyen par camion ;
- rendement machine = tonnage produit / heures travaillees ;
- disponibilite machine = (heures travaillees - temps d'arret) / heures travaillees ;
- stock final = stock initial + production declaree + entrees utilisables - sorties
  vendues (+ corrections d'inventaire), maintenu via les triggers SQL sur
  `stock_movements` et recalculable via la fonction SQL `recalculate_stock` ;
- alertes automatiques : stock faible / bientot en rupture (seuils `min_stock_kg` /
  `max_stock_kg` du produit), machine arretee longtemps, production ou rendement
  anormalement faibles par rapport a la moyenne recente.

## Mode sombre

Un bouton "Mode sombre / Mode clair" est disponible dans la barre laterale. Le choix est
memorise dans le navigateur (`localStorage`) et applique sans effet de clignotement au
chargement (script inline dans `src/app/layout.tsx`).

## Diagnostic et gestion des erreurs

Si l'application affiche un ecran d'erreur generique au lieu de se charger, c'est le
plus souvent un probleme de configuration Supabase :

- **`/config-error`** : page de diagnostic accessible meme sans configuration valide.
  Elle indique precisement quelle variable d'environnement manque ou est invalide
  (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Le middleware y
  redirige automatiquement toute page protegee si la configuration est absente, au
  lieu de faire planter la requete.
- **Ecrans d'erreur applicatifs** (`error.tsx` / `global-error.tsx`) : si une erreur
  survient ailleurs (table manquante, droits RLS insuffisants, panne reseau...), une
  page claire affiche le message technique et une reference (digest), avec un bouton
  "Reessayer" plutot qu'un plantage silencieux.
- **Bannières d'erreur de donnees** : sur les pages Tableau de bord, Bons de pesee,
  Production et Stocks, si une requete Supabase echoue (table absente, RLS bloquante),
  un encart rouge liste precisement quelle donnee n'a pas pu etre chargee.
- **Logs serveur** : chaque erreur (config, authentification, RLS, requete) est
  loguee cote serveur avec un prefixe (`[Supabase][Config]`, `[Auth]`,
  `[Supabase][<Page>]`) pour faciliter le diagnostic dans les logs Vercel / du
  terminal `npm run dev`.

Rappel important : les variables `NEXT_PUBLIC_*` sont figees au moment du **build**
Next.js, pas lues a l'execution. Sur Vercel, apres avoir ajoute ou corrige une
variable d'environnement, il faut redeployer (un simple redemarrage ne suffit pas).

## Tests

Des tests unitaires couvrent les fonctions de calcul metier (poids net, rendement,
disponibilite, formule de stock, seuils d'alerte, synthese du jour) :

```bash
npm test
```

Ces tests ne necessitent pas de connexion Supabase (fonctions pures). Pour la
verification bout-en-bout (authentification, RLS, exports), suivez la procedure
manuelle ci-dessous.

## Procedure de test (donnees fictives)

Pour simuler une journee complete d'exploitation avant la mise en service :

1. Executez `supabase/schema.sql` (ou `0002_v2.sql` sur une base existante).
2. Executez [`supabase/seed.sql`](./supabase/seed.sql) dans le SQL Editor Supabase. Il
   cree 3 clients, 5 camions (3 TPF + 2 exterieurs), initialise le stock des 4 produits
   de demarrage, insere 9 bons de pesee repartis sur la journee (entrees, sorties,
   decharges, TPF et exterieurs), 2 declarations de production (dont un arret machine de
   45 minutes sur le concasseur) et une correction d'inventaire. Le script est
   idempotent : le rejouer le meme jour ne duplique rien.
3. Verifiez, avec un compte de chaque role (`admin`, `responsable_site`,
   `operateur_bascule`, `lecture_seule`) :
   - **Connexion / roles** : chaque role voit le menu attendu (`lecture_seule` ne voit
     ni "Ajouter un bon" ni "Parametres", `operateur_bascule` ne voit pas "Parametres").
   - **Tableau de bord** : les KPIs du jour correspondent aux 9 bons du seed (tonnage
     TPF/exterieur, camions, clients), l'alerte "stock faible" apparait pour le sable
     (stock volontairement bas dans le seed), les graphiques de tendance s'affichent.
   - **Bons de pesee** : filtrer par client/produit/type de camion/operation ; ouvrir
     un bon en modification, changer le poids brut et verifier que le stock du produit
     concerne est recalcule (page Stocks) ; supprimer un bon (roles admin uniquement) et
     verifier que le stock revient a la valeur d'avant creation.
   - **Ajouter un bon** : creer un bon avec poids net vide et verifier le calcul
     automatique (brut - tare).
   - **Production** : declarer une production avec un temps d'arret et verifier que la
     disponibilite machine s'actualise sur la page Production et le tableau de bord.
   - **Stocks** : la carte du sable doit apparaitre en orange/rouge (sous le seuil
     minimum) ; appliquer une correction d'inventaire et verifier l'historique.
   - **Rapports** : generer un export PDF et un export Excel (bons, camions TPF,
     production) et verifier l'en-tete TPF et les totaux.
   - **Parametres** (admin) : changer le role d'un utilisateur, ajuster le prix d'un
     produit.
   - **Mode sombre** : basculer le theme et verifier la lisibilite sur chaque page.
4. Une fois la validation faite, vous pouvez retirer les donnees de test (bons
   `SEED-*`, clients/camions de demonstration) avant la mise en production reelle.

## Structure du projet

```
src/
  app/
    login/                  page de connexion
    (app)/                  zone protegee (sidebar + topbar)
      dashboard/            tableau de bord temps reel + resume du jour + alertes
      tickets/ , tickets/new/ , tickets/[id]/edit/ , tickets/scan/
      production/
      stocks/
      clients/
      trucks/
      import/               architecture d'import (non fonctionnel)
      reports/
      historique/           comparaisons mensuelles/annuelles
      settings/
    auth/sign-out/          route de deconnexion
  components/               Logo, Sidebar, KpiCard, AlertsPanel, ThemeToggle, icons
  lib/
    supabase/               clients Supabase (browser, server) + middleware
    calculations.ts         fonctions de calcul metier (+ tests dans __tests__/)
    export/                 export PDF (jsPDF) et Excel (ExcelJS)
    types.ts                types partages (miroir du schema SQL)
supabase/
  schema.sql                schema complet a jour (V2)
  migrations/0002_v2.sql    migration incrementale pour une base V1 existante
  seed.sql                  donnees fictives pour tester une journee complete
```

## Securite des dependances

`npm audit` ne remonte plus aucune vulnerabilite critique/haute sur les dependances
d'execution utilisees par l'application elle-meme (jsPDF a ete mis a jour vers la 4.x,
le module `xlsx` a ete remplace par `exceljs` pour l'export Excel). Il reste quelques
avertissements moderes/eleves uniquement lies aux outils de developpement (ESLint,
`glob` interne a Next.js) ou a des dependances transitives sans exploitation realiste
dans ce contexte (`uuid` cote `exceljs`, `postcss` embarque par Next.js). Executez
`npm audit` avant chaque mise en production pour vérifier l'etat courant.

## Prochaines etapes suggerees

- Import CSV/Excel des bons de pesee (architecture prevue sur `/import`, a rendre
  fonctionnel).
- Connexion automatique au terminal Arpege Master K / IDE 500 (mode 3, via API/serie).
- Lecture IA/OCR des bons papier (interface prete sur `/tickets/scan`, moteur a
  connecter).
- Invitation d'utilisateurs directement depuis l'application (necessite une fonction
  serveur utilisant la `service_role` key de Supabase, a ne jamais exposer cote client).
- Stockage historique des rapports generes dans la table `reports` + Supabase Storage.
- Edition des declarations de production (seule la suppression est disponible en V2).
