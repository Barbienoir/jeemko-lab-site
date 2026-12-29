# Commandes sur le serveur (Supabase)

Le site reste statique (Vercel et GitHub Pages). Les commandes sont enregistrées dans une base Supabase :
l'atelier les voit toutes, depuis n'importe quel appareil. Tant que les deux clés sont vides dans
`.env.production`, le site garde les commandes sur l'appareil, comme avant.

## Mise en service

1. Créer un projet gratuit sur supabase.com.
2. SQL Editor : coller tout `commandes.sql`, puis Run.
3. Authentication → Users → Add user : e-mail et mot de passe de l'atelier (cocher la confirmation automatique).
4. SQL Editor : donner l'accès à ce compte.

   ```sql
   insert into public.atelier_membres
   select id from auth.users where email = 'adresse-de-l-atelier';
   ```

5. Copier l'adresse du projet et la clé publique (« publishable », ou « anon ») dans `.env.production`,
   puis fusionner sur `main` : les deux hébergements se mettent à jour.

La clé publique peut être dans le dépôt : elle ne donne que les droits décrits plus bas.
La clé « secret » ou « service_role » ne doit jamais y être.

## Qui voit quoi

| | Visiteur | Client avec son lien | Atelier connecté |
|---|---|---|---|
| Passer une commande | oui | oui | oui |
| Lire une commande | non | la sienne, sans la note interne | toutes |
| Écrire un message | non | sur la sienne | sur toutes |
| Modifier, archiver | non | non | oui |
| Supprimer | non | non | non |

- Le numéro, le lien secret et la date sont créés par la base. Le paiement arrive toujours « À vérifier ».
- Les montants viennent du navigateur du client : l'atelier vérifie le total avant de lancer la fabrication.
- La recherche par numéro de téléphone est retirée en mode serveur : elle montrerait l'adresse d'un client à
  toute personne qui connaît son numéro.
- 100 commandes par heure au maximum, contre les envois automatiques.

## Limites de l'offre gratuite

500 Mo de base, pause du projet après une semaine sans activité (à relancer depuis Supabase),
pas de sauvegarde automatique : exporter la table `commandes` de temps en temps (Table Editor → Export).

## Ce qui reste sur l'appareil

Demandes de devis, avis, réglages de l'atelier (prix, catalogue), comptes clients et fichiers STL.
