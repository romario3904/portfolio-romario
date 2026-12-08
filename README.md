# Portfolio — TODY Eugène Romario

Portfolio d'ingénieur full stack, diplômé de l'École Nationale d'Informatique (ENI), Madagascar.
Site statique en HTML, CSS, JavaScript natif et Bootstrap 5, sans framework ni dépendance npm.

## Contenu

- **Accueil** : présentation, téléchargement du CV, liens LinkedIn / GitHub
- **À propos** : profil et coordonnées
- **Compétences** : frontend, backend, données, outils et DevOps
- **Projets** : 4 projets détaillés et une grille « Autres projets », avec démo en ligne et/ou galerie de captures
- **Contact** : formulaire envoyé via [Formspree](https://formspree.io)

## Structure

```
index.html              # Squelette : <head>, placeholders des sections, modales de captures
sections/*.html         # Contenu de chaque section (header, hero, about, skills, projects, contact, footer)
css/style.css           # Styles personnalisés
css/bootstrap.min.css   # Bootstrap 5 (local)
css/all.min.css         # Font Awesome 6 (local, polices dans webfonts/)
js/main.js              # Chargement des sections, navigation, animations, formulaire
js/bootstrap.bundle.min.js
assets/                 # CV (PDF) et images (assets/img/)
scripts/
  validate-portfolio.js # Vérifications (lint + test)
  build-dist.js         # Build de production vers dist/
```

### Fonctionnement des sections

Dans `index.html`, chaque section est un placeholder :

```html
<div data-section="sections/projects.html"></div>
```

- **En développement**, `js/main.js` charge ces fichiers avec `fetch()`. Il faut donc un serveur local : ouvrir `index.html` directement (`file://`) ne fonctionne pas.
- **En production**, `npm run build` insère le contenu des sections directement dans `dist/index.html`. La page est complète dès le chargement, ce qui est meilleur pour le référencement et les aperçus de partage.

## Développement local

```bash
npx serve .          # ou : python -m http.server 8000
```

## Scripts

| Commande | Rôle |
|---|---|
| `npm run lint` | Structure HTML : balises fermées, `id` en double, `alt` manquants, liens `target="_blank"` sans `rel`, ancres et modales sans cible |
| `npm test` | Fichiers requis et ressources locales référencées (index, sections, CSS) |
| `npm run build` | Génère `dist/` (sections intégrées dans `index.html`) |
| `npm run ci` | Les trois à la suite |

## Modifier le contenu

- **Ajouter un projet** : dupliquer un `<article class="project-featured">` (projet détaillé) ou une carte `project-card-mini` (grille « Autres projets ») dans `sections/projects.html`. Mettre la capture en WebP dans `assets/img/<projet>/`.
- **Galerie de captures** : ajouter une modale dans `index.html`, puis un bouton `data-bs-toggle="modal" data-bs-target="#idDeLaModale"` dans le projet.
- **Animation décalée** : ajouter `data-delay="200"` (en ms) à un élément `.fade-in`.
- **Couleurs** : variables CSS en tête du bloc « Redesign » de `css/style.css` (`--bg-main`, `--accent-main`…).

## Déploiement

- **GitHub Pages** : `.github/workflows/ci-cd.yml` lance lint, tests et build sur chaque PR et chaque push. Sur `main`, le contenu de `dist/` est publié. Dans les paramètres du dépôt, *Pages* doit avoir pour source **GitHub Actions**.
- **Vercel** : `vercel.json` lance `npm run build`, sert `dist/` et ajoute les en-têtes de sécurité (CSP, etc.) et de cache.

> La CSP de `vercel.json` n'autorise que les domaines utilisés (Google Fonts, Formspree, placehold.co). Tout nouveau service externe doit y être ajouté.

## Contact

- Email : romarioeugene4@gmail.com
- LinkedIn : [eugene-romario](https://www.linkedin.com/in/eugene-romario/)
- GitHub : [romario3904](https://github.com/romario3904)
