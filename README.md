# WeddingTCG

Jeu de cartes mobile pour les invités du mariage A & K. Nuxt 4, Vue 3, Nuxt UI/Tailwind, PostgreSQL et Prisma. Entrée sans compte : une identité UUID est conservée sur le téléphone.

## Démarrage local

Pré requis : Node.js 22.12+ et pnpm, Docker avec Compose (ou une base PostgreSQL accessible).

```bash
pnpm install
cp .env.example .env
docker compose up -d
pnpm db:generate
pnpm exec prisma migrate deploy
pnpm db:seed
pnpm dev
```

Ouvrir http://localhost:3000. PostgreSQL local écoute sur le port 5438. Le fichier `.env` est exclu de Git. Le monogramme est dans `public/images/ak-monogramme.png`.

## Invités

Remplacer les entrées de `prisma/data/cards.json` par les invités réels, avec un identifiant stable et unique, un nom, une description et une URL d'image. Placer les photos dans `public/images/` et utiliser `/images/nom-du-fichier.jpg`. Au moins trois invités différents doivent être définis pour composer les boosters. Les huit invités et portraits SVG livrés sont des données de démonstration.

`pnpm db:seed` synchronise les cartes par identifiant sans créer de doublons. Il ne supprime pas automatiquement les anciens invités : pour préparer une liste définitive, utiliser une nouvelle base avant l'événement. Ne changer aucun identifiant une fois le jeu commencé.

## Règles

- 5 boosters au premier lancement; un nouveau booster à chaque heure pile, maximum 5 en réserve.
- Un booster attribue 3 cartes différentes, avec un nombre illimité d'exemplaires entre les boosters.
- 25 % de chance par booster d'obtenir une holographique, uniquement en troisième position.
- Le premier personnage apparaît directement; les deux suivants sont révélés au clic ou par balayage vers la gauche. Les cartes découvertes peuvent être revues par balayage dans un écran plein, puis « Terminer » permet de revenir à l’accueil. Les cartes sont enregistrées dès l’ouverture.
- Les dons transfèrent un exemplaire avec sa variante via `/claim?token=…`. Un QR en attente peut être retrouvé en sélectionnant le même exemplaire. Fermer la modale ne révoque pas le don.

## Vérifications

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Les tests d'intégration utilisent `DATABASE_URL` et créent des joueurs UUID temporaires qu'ils nettoient à la fin. Utiliser une base locale de développement avec le seed de démonstration, jamais la base de l'événement. Les tests couvrent les ouvertures et dons concurrents sur PostgreSQL, l'annulation des transactions, les tirages, les timers, la révélation et le nettoyage de la caméra. La lecture physique d'un QR doit aussi être vérifiée sur deux téléphones.

## Exécution en production

```bash
pnpm install --frozen-lockfile
pnpm db:generate
pnpm exec prisma migrate deploy
pnpm db:seed
pnpm build
node --env-file=.env .output/server/index.mjs
```

Utiliser une vraie URL PostgreSQL et un domaine HTTPS pour la caméra mobile. Les liens QR sont générés avec l'origine du site courant; les deux téléphones doivent accéder à la même origine. Une adresse LAN en HTTP permet de consulter le jeu mais la plupart des navigateurs mobiles refusent la caméra hors HTTPS. `localhost` est autorisé pour le développement.

La collection appartient à l'identité enregistrée dans le navigateur : effacer ses données ou changer de navigateur crée une nouvelle collection. Connaître cet UUID donne accès à la collection correspondante. Aucune récupération de compte n'est prévue.

## GitHub

Le dépôt distant `origin` pointe vers `https://github.com/kevin-carangeot/WeddingTCG.git`. Les changements sont sur `feat/wedding-tcg`. Si l'authentification GitHub n'est pas configurée, configurer votre accès puis vérifier `git fetch origin` avant de pousser la branche :

```bash
git push -u origin feat/wedding-tcg
```

Aucun déploiement ni push forcé n'est effectué par ce projet.
