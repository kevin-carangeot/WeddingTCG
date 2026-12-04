# WeddingTCG

Jeu de cartes mobile pour les invités du mariage A & K. Nuxt 4, Vue 3, Nuxt UI/Tailwind, PostgreSQL et Prisma. Entrée sans compte : une identité UUID est conservée sur le téléphone.

## Aperçu mobile

![Écran d’accueil mobile : ouverture des paquets et navigation flottante](docs/images/home-mobile.png)

L’accueil permet d’ouvrir les paquets disponibles. La barre flottante donne accès aux paquets, à la collection et au scanner de QR codes pour partager une carte. Chaque invité commence sans compte ; sa collection est associée au navigateur de son téléphone.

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

Remplacer les entrées de `prisma/data/cards.json` par les invités réels, avec un identifiant stable et unique, un nom, une description et une URL d'image. Placer les photos dans `public/images/` et utiliser `/images/nom-du-fichier.jpg`. Au moins trois invités différents doivent être définis pour composer les paquets. Les huit invités et portraits SVG livrés sont des données de démonstration.

`pnpm db:seed` synchronise les cartes par identifiant sans créer de doublons. Il ne supprime pas automatiquement les anciens invités : pour préparer une liste définitive, utiliser une nouvelle base avant l'événement. Ne changer aucun identifiant une fois le jeu commencé.

## Règles

- 5 paquets au premier lancement; un nouveau paquet toutes les 15 minutes (:00, :15, :30, :45), maximum 5 en réserve.
- Un paquet attribue 3 cartes différentes, avec un nombre illimité d'exemplaires entre les paquets.
- Tant qu'il manque une version basique d'une carte disponible dans les paquets, seule la troisième carte a 25 % de chances d'être holographique.
- Une fois toutes ces versions basiques obtenues, les cartes tirées en deuxième et troisième position ont chacune 35 % de chances d'être holographiques. Les deux tirages sont indépendants, ce qui donne 12,25 % de chances d'obtenir deux holographiques dans le même paquet. Si seule la carte tirée en deuxième position est holographique, elle est déplacée en dernière position pour être révélée à la fin.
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

## Déploiement sur Vercel

1. Pousser les changements et toutes les photos de `public/images/` sur GitHub.
2. Importer le dépôt dans Vercel. Le fichier `vercel.json` sélectionne Nuxt et la commande `npm run build:vercel`. Utiliser Node.js 22.x et conserver le répertoire de sortie détecté par Nuxt.
3. Créer une base PostgreSQL hébergée (par exemple via le Marketplace Vercel), puis connecter la base au projet pour obtenir `DATABASE_POSTGRES_URL` dans les variables d’environnement **Production**. `DATABASE_URL` reste acceptée en secours pour le développement local. Utiliser une URL PostgreSQL compatible avec `pg`, pas l’adresse locale de `.env.example`.
4. Déployer : le client Prisma est généré, les migrations sont appliquées et les cartes de `prisma/data/cards.json` sont synchronisées avant la compilation Nuxt.
5. Vérifier sur l’URL HTTPS publique : ouverture d’un paquet, collection, puis don par QR code sur deux téléphones.

Une base neuve commence avec des collections vides et 5 paquets pour chaque nouveau joueur. Le seed importe uniquement les définitions de cartes ; il ne transfère pas les collections locales.

Pour les déploiements **Preview**, renseigner `DATABASE_POSTGRES_URL` (ou `DATABASE_URL`) vers une base de test distincte. Les migrations et le seed ne sont pas exécutés automatiquement en Preview : initialiser cette base séparément avec `prisma migrate deploy` et `prisma db seed`. Ne pas partager la base de production avec les aperçus.

Les QR codes utilisent le domaine courant. Utiliser une URL de production stable pour les invités ; les identités locales dans le navigateur ne sont pas transférées automatiquement de `localhost` vers ce domaine.
