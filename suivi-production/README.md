# TPF — Suivi Production Concasseur (application locale)

Application 100 % locale pour le suivi de production du concasseur du Groupe TPF,
à partir des bons de pesée.

## Lancement

Aucune installation, aucun serveur : **double-cliquer sur `index.html`**.
Fonctionne sur ordinateur, tablette et téléphone (ouvrir le fichier dans Chrome,
Edge, Firefox ou Safari).

## Contenu du dossier

```
suivi-production/
├── index.html            ← l'application complète (à double-cliquer)
└── assets/
    └── logo-tpf.png      ← logo TPF affiché dans l'application et les rapports
```

## Fonctions

- **➕ Ajouter** : photos du bon de pesée (appareil photo ou galerie), puis saisie
  de tous les champs : date, heure, n° de pesée, n° DSD, véhicule, client,
  produit, chantier, référence commande, opérateur, brut kg, PT/tare kg.
  Le **net est calculé automatiquement** (brut − tare) et reste corrigeable.
- **🔍 Lecture auto (OCR)** : optionnelle, nécessite internet la première fois.
  Si elle échoue ou sans connexion, un message s'affiche et **la saisie manuelle
  fonctionne toujours** — l'application n'est jamais bloquée.
- **📋 Bons** : liste, recherche, modification, suppression, photos consultables.
- **📊 Stats** : total vendu (t), nombre de camions, tonnes par client / produit /
  chantier, production moyenne (t/h), stock estimé, production jour / semaine /
  mois / année. Filtrable par période.
- **📄 Rapport** : rapport propre avec logo TPF, **Export PDF** (via la fenêtre
  d'impression → « Enregistrer au format PDF ») et **Export CSV** (ouvrable
  dans Excel).
- **⚙️ Réglages** : stock initial et production cumulée (pour le stock estimé),
  sauvegarde/restauration JSON, effacement complet.

## Données

Tout est conservé dans le **localStorage du navigateur** (~5 Mo). Les photos
sont compressées automatiquement. Faire régulièrement une **sauvegarde JSON**
(onglet Réglages) : elle contient bons, photos et paramètres, et peut être
restaurée sur un autre appareil.

⚠️ Les données sont liées au navigateur et à l'emplacement du fichier : ne pas
vider les données de navigation sans avoir fait une sauvegarde JSON.
