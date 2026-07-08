# Ergo Space — Shopify Theme

Thème Shopify **Online Store 2.0** minimaliste et premium pour une boutique
d'accessoires ergonomiques (bureau, télétravail, organisation, confort).

> ⚠️ Ce fichier README est fourni à titre de documentation dans le dépôt.
> Il n'est **pas inclus** dans le fichier `.zip` d'import Shopify.

## Installation

1. Récupérez le fichier `ergo-space-theme.zip` (à la racine du dépôt).
2. Dans l'admin Shopify : **Boutique en ligne → Thèmes → Ajouter un thème → Importer un fichier zip**.
3. Sélectionnez `ergo-space-theme.zip`, puis cliquez sur **Personnaliser**.

## Configuration recommandée après import

Le thème fonctionne immédiatement avec des images de remplacement, mais pour un
rendu complet :

1. **Menus** : créez/complétez les menus `main-menu` (header) et `footer`
   dans **Navigation**.
2. **Collections** : créez les collections `Comfort`, `Workspace`,
   `Organization`, `Productivity`, puis assignez-les aux 4 blocs de la section
   « Featured collections » de la page d'accueil.
3. **Best-sellers** : créez une collection « Best sellers » et sélectionnez-la
   dans la section « Featured products ».
4. **Bundles** : créez 3 produits bundle (Pack Télétravail, Pack Confort,
   Pack Bureau Premium) et associez-les aux blocs de la section « Bundles ».
5. **Produits suggérés** : ajoutez vos produits, par exemple :
   - Ergonomic lumbar pillow, Seat cushion, Ergonomic footrest
   - Aluminum laptop stand, Laptop stand with keyboard storage
   - Vertical ergonomic mouse, Ergonomic mouse pad, XXL desk mat
   - Premium phone stand, Cable organizer, Monitor light bar, Desk lamp

## Palette

| Rôle | Couleur |
| --- | --- |
| Fond | `#FFFFFF` |
| Fond secondaire | `#F5F5F2` |
| Texte | `#2E2E2E` |
| Accent (vert sauge) | `#6B8F71` |

Toutes les couleurs, polices (Poppins / Work Sans par défaut), espacements et
rayons sont modifiables dans **Personnaliser → Paramètres du thème**.

## Structure

```
assets/      base.css, theme.js
config/      settings_schema.json, settings_data.json
layout/      theme.liquid
locales/     en.default.json
sections/    header, footer, hero, featured-products, featured-collections,
             bundle-section, benefits, testimonials, faq, main-* (product,
             collection, page, cart, search, 404, blog, article, list-collections)
snippets/    product-card.liquid, price.liquid
templates/   index, product, collection, page, cart, search, 404, blog,
             article, list-collections (JSON) + gift_card.liquid
```

Aucune dépendance externe : uniquement du Liquid, du CSS et ~60 lignes de
JavaScript vanilla. Toutes les sections sont éditables (textes, images, blocs)
depuis l'éditeur de thème Shopify.
