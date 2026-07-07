# TPF Recyclage

Plateforme SaaS de gestion pour un site de recyclage BTP (pont-bascule, concasseur,
cribleur, camions TPF et clients exterieurs). MVP fonctionnel construit avec
Next.js (App Router), TypeScript, Tailwind CSS et Supabase (base de donnees +
authentification).

Le logiciel ne remplace pas le terminal de pesee existant (Arpege Master K / IDE 500).
Il fonctionne en 3 modes :

1. **Saisie manuelle** des bons de pesee (disponible dans ce MVP).
2. **Import CSV/Excel** (a implementer dans une prochaine iteration - le champ
   `weighbridge_tickets.source` prevoit deja la valeur `import`).
3. **Connexion automatique** au terminal de pesee (a implementer plus tard - le champ
   `source` prevoit deja la valeur `automatique`).

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Supabase (Postgres + Auth + RLS)
- Recharts (graphiques)
- jsPDF / jsPDF-AutoTable (export PDF)
- SheetJS / xlsx (export Excel)

## Mise en route

### 1. Creer le projet Supabase

1. Creer un projet sur [supabase.com](https://supabase.com).
2. Dans **SQL Editor**, executer le contenu de [`supabase/schema.sql`](./supabase/schema.sql).
   Ce script cree :
   - les tables : `profiles`, `clients`, `products`, `trucks`, `weighbridge_tickets`,
     `production_logs`, `stock_levels`, `stock_movements`, `reports` ;
   - les triggers de calcul automatique (poids net, heures travaillees, mise a jour du
     stock theorique a chaque mouvement) ;
   - les politiques RLS (lecture pour tout utilisateur authentifie, ecriture reservee
     aux roles `admin`, `responsable_site`, `operateur_bascule`, suppression reservee
     a `admin` / `responsable_site`) ;
   - un trigger qui cree automatiquement un `profile` (role `lecture_seule` par defaut)
     a la creation d'un utilisateur Supabase Auth ;
   - quelques produits de demarrage.
3. Dans **Project Settings > API**, recuperer `Project URL` et `anon public key`.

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
- `/dashboard` - Tableau de bord (KPIs, graphiques, stock theorique)
- `/tickets` - Bons de pesee (liste filtrable)
- `/tickets/new` - Ajouter un bon (saisie manuelle, calcul auto du poids net)
- `/production` - Declaration et suivi de la production journaliere
- `/stocks` - Stock theorique par produit, corrections d'inventaire, historique
- `/clients` - Gestion des clients exterieurs
- `/trucks` - Gestion de la flotte de camions (TPF et exterieurs suivis)
- `/reports` - Exports PDF/Excel (bons, camions TPF, clients exterieurs, par client,
  par produit, production machine)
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
- stock final = stock initial + production declaree + entrees utilisables - sorties
  vendues (+ corrections d'inventaire), maintenu via les triggers SQL sur
  `stock_movements` et recalculable via la fonction SQL `recalculate_stock`.

## Structure du projet

```
src/
  app/
    login/                  page de connexion
    (app)/                  zone protegee (sidebar + topbar)
      dashboard/
      tickets/ , tickets/new/
      production/
      stocks/
      clients/
      trucks/
      reports/
      settings/
    auth/sign-out/          route de deconnexion
  components/               Logo, Sidebar, KpiCard
  lib/
    supabase/               clients Supabase (browser, server) + middleware
    calculations.ts         fonctions de calcul metier
    export/                 export PDF (jsPDF) et Excel (xlsx)
    types.ts                types partages (miroir du schema SQL)
supabase/
  schema.sql                tables, triggers, RLS, donnees de demarrage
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

- Import CSV/Excel des bons de pesee (mode 2).
- Connexion automatique au terminal Arpege Master K / IDE 500 (mode 3, via API/serie).
- Edition/suppression fine des bons et des declarations de production.
- Invitation d'utilisateurs directement depuis l'application (necessite une fonction
  serveur utilisant la `service_role` key de Supabase, a ne jamais exposer cote client).
- Stockage historique des rapports generes dans la table `reports` + Supabase Storage.
