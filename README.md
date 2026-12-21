# Jeemko Lab · site

Site de Jeemko Lab, objets personnalisés imprimés en 3D à Dakar.
Vite + React + Tailwind, mode clair/sombre, français/anglais.

## Lancer en local

```bash
npm install
npm run dev
```

## Mettre en ligne

Chaque envoi sur la branche `main` construit le site et le publie sur GitHub Pages
(`.github/workflows/deploy.yml`). Dans le dépôt : Settings → Pages → Source : « GitHub Actions ».

## Parcours V2 (retours du 21-12)

- Accueil « Envie d’un objet ? » → univers (`UNIVERS` dans `src/data.js`) → modèles les plus demandés.
- Demande libre avec photo, suggestions de modèles et import STL : `src/parcours.jsx`.
- Studio en étapes (couleur, texte, logo ou photo, prix) avec 5 couleurs : `src/studio.jsx`.
- Plus de menu burger : barre d’onglets en bas sur mobile et tablette. Packs et écran Filaments retirés.

## Packs, créations et serveur

- Packs personnalisables et collection Noël (visible du 1er au 31 décembre, réglable
  dans l'Atelier) : `src/packs.js` (données et prix), `src/packs.jsx` (pages).
- Créations sauvegardées avec un code JMK : `src/creations.js`.
- Analyse et validation des STL : `src/lib/stl.js`.
- Back-office (Packs, Fichiers STL, Créations clients) : `src/atelier.jsx`.
- Serveur optionnel (analyse STL, base des créations, prix qui font foi) :
  `npm run serveur`, voir [server/LISEZMOI.md](server/LISEZMOI.md).
