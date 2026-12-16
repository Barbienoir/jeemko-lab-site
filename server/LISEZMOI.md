# Serveur Jeemko Lab

Le site public est statique (GitHub Pages). Il fonctionne seul : prix, packs,
visionneuse 3D, texte en 3D, dictée et sauvegarde des créations marchent dans
le navigateur. Ce serveur ajoute ce qui ne peut pas être fait de façon fiable
dans le navigateur.

## Ce que fait le serveur

| Route | Rôle | Accès |
|---|---|---|
| `GET /api/sante` | Vérifier que le serveur répond | public |
| `GET /api/packs` | Packs visibles aujourd'hui (saison Noël comprise) | public |
| `POST /api/prix/pack` | Prix d'un pack qui fait foi à la commande | public |
| `POST /api/prix/objet` | Prix d'un objet (catalogue, taille, finition) | public |
| `POST /api/stl/analyse` | Analyse STL : dimensions, volume, étanchéité, poids, prix ; garde le fichier | public |
| `GET /api/stl`, `PATCH /api/stl/:id` | File des STL à valider, réparer ou refuser | atelier |
| `POST /api/creations` | Sauvegarder une création, renvoie un code JMK-XXXX-XXXX (90 jours) | public |
| `GET /api/creations/:code` | Retrouver une création sur n'importe quel appareil | public |
| `GET /api/creations?tel=` | Créations d'un client ; sans `tel`, toutes (atelier) | public / atelier |
| `GET`/`PUT /api/config` | Réglages de l'atelier (packs, prix, saison) | atelier |

Les routes « atelier » demandent l'en-tête `Authorization: Bearer <ATELIER_TOKEN>`.
Dans le back-office, le jeton se colle dans le champ « Jeton serveur ».

## Lancer en local

```bash
ATELIER_TOKEN=un-secret npm run serveur          # http://localhost:8787
VITE_API_URL=http://localhost:8787 npm run dev   # le site utilise alors le serveur
```

Variables : `PORT` (8787), `ATELIER_TOKEN`, `ORIGINE_AUTORISEE` (domaine du site,
`*` par défaut), `DONNEES` (dossier des fichiers JSON, `server/donnees` par défaut).

Sans `VITE_API_URL`, le site garde tout sur l'appareil (localStorage) : c'est le
mode actuel de GitHub Pages.

## Pour la production

- **Hébergement** : un petit service Node (Render, Railway, Fly.io ou un VPS).
  Node 18+ suffit, aucune dépendance à installer.
- **Base de données** : les fichiers JSON conviennent pour tester. En production,
  remplacer `lire`/`ecrire` par PostgreSQL ou Supabase (tables `creations`,
  `fichiers_stl`, `config`), et stocker les STL dans un stockage objet
  (Supabase Storage, S3, Cloudflare R2).
- **Construire le site** avec `VITE_API_URL=https://api.votre-domaine` (variable
  à ajouter dans `.github/workflows/deploy.yml`).

## Ce qui demande un service externe

- Notifications WhatsApp ou SMS au client (WhatsApp Business API, Twilio,
  Orange SMS API). Aujourd'hui le site ouvre un lien WhatsApp pré-rempli.
- Paiement en ligne Wave / Orange Money (API marchand).
- Dictée vocale : elle utilise la reconnaissance vocale du navigateur (Chrome,
  Edge, Safari). Firefox ne la propose pas ; pour tous les navigateurs il faudrait
  un service de transcription (par exemple Whisper).
- Réparation automatique des STL (trous, normales) : à faire avec un outil comme
  admesh ou PrusaSlicer en ligne de commande sur le serveur. Aujourd'hui le
  serveur détecte les défauts et l'atelier décide.
