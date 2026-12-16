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

## Packs, créations et serveur

- Packs personnalisables et collection Noël (visible du 1er au 31 décembre, réglable
  dans l'Atelier) : `src/packs.js` (données et prix), `src/packs.jsx` (pages).
- Créations sauvegardées avec un code JMK : `src/creations.js`.
- Analyse et validation des STL : `src/lib/stl.js`.
- Back-office (Packs, Fichiers STL, Créations clients) : `src/atelier.jsx`.
- Serveur optionnel (analyse STL, base des créations, prix qui font foi) :
  `npm run serveur`, voir [server/LISEZMOI.md](server/LISEZMOI.md).
