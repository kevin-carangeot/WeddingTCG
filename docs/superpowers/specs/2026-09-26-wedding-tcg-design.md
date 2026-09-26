# WeddingTCG — conception

## Objectif et périmètre

Application mobile pour les invités d'un mariage : entrée immédiate sans compte ni formulaire, ouverture de boosters, collection des invités et dons par QR code. Interface française, sombre par défaut, minimaliste, avec de grandes zones tactiles et sans interaction dépendant du survol.

## Architecture

Nuxt 4, Vue 3 Composition API et `<script setup lang="ts">`. Tailwind CSS et Nuxt UI pour les boutons, notifications et modales. API Nitro, PostgreSQL et Prisma. TypeScript strict, ESLint et Prettier. Composables `useUser`, `useCollection`, `useCountdown` et `useGift`. Le scanner client utilise `html5-qrcode`; les QR de don sont générés localement.

Le monogramme existant sera déplacé vers `public/images/ak-monogramme.png`. Le paquet sera construit en HTML/CSS, crème et argent doux, avec bords scellés crantés et monogramme bordeaux central.

## Données

- User : id UUID, createdAt, lastClaimedHour entier, boostersCount entier entre 0 et 5.
- Card : id chaîne, name, description texte et imageUrl. Liste commune des cartes possibles représentant les invités, sans stock ni limite d'exemplaires.
- Collection : id UUID, userId, cardId, isHolographic et acquiredAt. Chaque ligne représente un exemplaire; les doublons sont autorisés.
- Gift : id UUID, collectionId, giverId, status PENDING ou CLAIMED, createdAt.

Les clés étrangères et index assurent l'intégrité et accélèrent la collection et les dons. Un seul don PENDING peut réserver un exemplaire à la fois. L'historique CLAIMED peut être conservé. Le seed idempotent lit `prisma/data/cards.json`; les données de démonstration seront clairement identifiées et remplaçables par les vrais invités.

## Identité et API

Le premier chargement client génère un UUID via `crypto.randomUUID()` et le conserve en localStorage. Chaque requête API métier envoie `X-User-Id`; le serveur rejette les headers absents ou invalides et crée automatiquement un User inconnu. Cet UUID est un secret porteur : connaître un UUID donne accès à sa collection. Aucune identité nominative ni récupération de compte n'est prévue.

La régénération est centralisée : `currentHour = floor(Date.now() / 3600000)`, ajout de `max(0, currentHour - lastClaimedHour)` au stock, plafonné à 5, puis mise à jour de l'heure. Une création reçoit 5 boosters. Les opérations concurrentes utilisent des transactions et verrouillages pour éviter les pertes de mise à jour.

Routes : GET `/api/user`, GET `/api/collection`, POST `/api/boosters/open`, POST `/api/gifts`, GET `/api/gifts/:id` et POST `/api/gifts/:id/claim`. Les corps et paramètres sont validés. Les erreurs métier utilisent des statuts HTTP et messages français.

## Boosters

Une ouverture consomme atomiquement un booster et crée 3 exemplaires de cartes différentes, tirées uniformément dans la liste des invités. Les trois `cardId` d'un même booster sont obligatoirement distincts, indépendamment de leur variante holographique. L'exclusion d'une carte tirée s'applique uniquement aux deux autres positions du même booster. La liste est intégralement disponible à chaque nouvelle ouverture : les tirages ne retirent aucune carte du jeu et aucun stock global de cartes n'existe. Le nombre d'exemplaires créés est illimité; seule la disponibilité des boosters limite les ouvertures. Le tirage ne tient pas compte de la collection du joueur : il peut obtenir à nouveau une carte lors d'un autre booster, et conserver des doublons, triplons ou davantage d'exemplaires.

Un booster contient au maximum une carte holographique, obligatoirement en troisième et dernière position de révélation. Un seul tirage par booster détermine avec 25 % de probabilité si la troisième carte est holographique. Les deux premières sont toujours normales. Les trois identités étant tirées uniformément, chaque identité sélectionnée a 1/12 (environ 8,33 %) de chance d'être la carte holographique avant attribution des positions; les probabilités ne sont pas indépendantes. L'API renvoie les exemplaires dans l'ordre de révélation et le client conserve cet ordre.

Le seed doit définir au moins trois invités différents pour permettre la composition des boosters. Aucun stock de cartes ne limite les tirages. Les ouvertures concurrentes ne peuvent pas produire un stock de boosters négatif. Le serveur est la source de vérité.

Le compte à rebours affiche le temps restant jusqu'à l'heure pile au format HH:MM:SS et obligatoirement 00:00:00 à stock plein. Au changement d'heure et au retour au premier plan, le client resynchronise le stock.

Après l'animation d'ouverture du paquet, le premier personnage apparaît directement, sans étape intermédiaire. Chaque clic sur « Carte suivante » révèle uniquement la carte suivante, jusqu'à la carte 3. Aucune avance automatique ni temporisée; les cartes 2 et 3 sont révélées par clic ou balayage. Un indicateur « 1 / 3 », « 2 / 3 », puis « 3 / 3 » accompagne la carte visible. Un balayage vers la gauche ou la flèche droite affiche la carte suivante et la révèle si elle est encore cachée; vers la droite ou la flèche gauche revient à la précédente. Un balayage sur la dernière carte ne ferme jamais la révélation. Trois repères discrets au-dessus du bouton indiquent la carte visible. « Carte suivante » révèle toujours la prochaine carte encore cachée, même après un retour à une carte précédente. Une fois les trois cartes révélées, le bouton « Terminer » ferme la révélation depuis toute carte. Cette révélation occupe le plein écran et ne se ferme pas par un toucher à l’extérieur ou la touche Échap. Les trois exemplaires sont attribués atomiquement côté serveur dès l'ouverture, même si le joueur quitte avant la fin de la révélation. Les animations respectent la préférence de réduction des mouvements.

## Dons

Un joueur sélectionne un exemplaire détenu. Le serveur vérifie son propriétaire et le réserve dans un Gift PENDING. Une deuxième demande pour cet exemplaire réutilise le don existant. Le QR contient l'URL du site `/claim?token=UUID_GIFT`. Polling toutes les 2,5 secondes tant que la modale est visible, arrêté à sa fermeture ou après réclamation.

La réclamation valide le don et interdit le don à soi-même. Dans une transaction, elle vérifie PENDING et la propriété actuelle, transfère l'exemplaire au destinataire et marque CLAIMED. Deux destinataires concurrents ne peuvent pas recevoir le même exemplaire. Si le don est déjà CLAIMED et que le demandeur détient encore l'exemplaire, la requête renvoie un succès sans nouveau transfert; sinon elle renvoie une erreur de don déjà réclamé. Le schéma ne mémorise pas le destinataire historique : après un nouveau don de cet exemplaire, le premier destinataire ne peut plus réclamer l'ancien lien. Les dons invalides ou déjà réclamés par un autre joueur ne modifient aucune donnée.

## Écrans

- `/` : paquet central, bouton « Ouvrir un Booster (3 Cartes) », stock X / 5, décompte et révélation des cartes.
- `/collection` : toutes les cartes des invités, cartes manquantes verrouillées et grisées, quantité et variante holographique visibles. Une modale permet de choisir l'exemplaire à donner et d'afficher le QR.
- `/scan` : activation explicite de la caméra, traitement des refus de permission et arrêt de la caméra à la sortie. Seules les URL de réclamation du site courant sont acceptées.
- `/claim` : traitement automatique puis redirection vers la collection avec notification de succès. Erreur lisible et navigation de secours si le token est invalide.

Une navigation mobile persistante relie accueil, collection et scan. Chargements, absence de cartes, indisponibilité réseau et erreurs serveur ont des états explicites. Pas de formulaire d'inscription.

## Validation et livraison

Initialiser Nuxt et ses outils, configurer PostgreSQL/Prisma et générer le schéma avant le front. Fournir migration, seed, `.env.example`, configuration PostgreSQL locale et README de démarrage. Vérifier formatage, lint, types et build. Tester les limites horaires, stock plein, création, ouverture atomique et dons concurrents sur PostgreSQL. Vérifier que chaque booster contient exactement 3 `cardId` distincts, que plusieurs boosters peuvent créer plusieurs exemplaires d'une même carte et que les tirages successifs ne réduisent jamais la liste des cartes disponibles. Avec une source aléatoire contrôlée, tester le seuil de 25 %, l'absence de cartes holographiques aux deux premières positions et le maximum d'une par booster. Vérifier que le premier personnage apparaît immédiatement et que les suivants ne sont jamais révélés sans clic, qu'un clic révèle une seule carte, que le client conserve l'ordre fourni par l'API et que la troisième mène à « Terminer ». Vérifier les vues mobiles et les états de caméra; le test réel du scanner nécessite une caméra et un contexte HTTPS ou localhost.

Le dépôt local a pour origin `https://github.com/kevin-carangeot/WeddingTCG.git`. Publication et lecture distante nécessitent les droits GitHub correspondants. Aucun déploiement public n'est inclus.
