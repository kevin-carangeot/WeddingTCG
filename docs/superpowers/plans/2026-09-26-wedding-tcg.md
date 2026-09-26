# WeddingTCG Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Livrer un jeu mobile de collection et de dons de cartes pour les invités du mariage.

**Architecture:** Nuxt 4 expose les vues Vue et les API Nitro. PostgreSQL/Prisma assurent la persistance et les transactions; les composables gèrent l'identité locale, les données et les interactions client.

**Tech Stack:** Nuxt 4, Vue 3, TypeScript strict, Nuxt UI, Tailwind CSS, PostgreSQL, Prisma, html5-qrcode, qrcode, Vitest, ESLint, Prettier.

**Spec:** `docs/superpowers/specs/2026-09-26-wedding-tcg-design.md`

## Global Constraints

- Interface française, sombre par défaut, mobile et sans formulaire d'inscription.
- Identité UUID dans localStorage, header `X-User-Id` sur toutes les API métier.
- Stock initial de 5 boosters, régénération à chaque heure réelle, plafond de 5.
- Trois cartes différentes par booster; exemplaires illimités entre boosters.
- Au maximum une holographique, troisième position, probabilité de 25 % par booster.
- Le premier personnage apparaît directement; les deux suivants exigent chacun un clic ou un balayage. Aucun défilement automatique.
- Boutons, modales et notifications via Nuxt UI.
- Initialiser et générer Prisma avant de développer le front.

## Review Focus

1. Requêtes simultanées : aucun booster perdu ni stock négatif, un seul bénéficiaire d'un don.
2. Fermeture ou perte réseau après ouverture : cartes persistées; aucun nouvel essai automatique de POST d'ouverture.
3. Retour après plusieurs heures : régénération plafonnée, décompte nul à stock plein.
4. QR externe ou permissions caméra refusées : rejet lisible, caméra arrêtée à la sortie.
5. Don réclamé puis exemplaire redonné : ancien lien incapable de reprendre la carte.

## Task 1: Socle Nuxt et données PostgreSQL

**Files:** `package.json`, `nuxt.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `.prettierrc`, `.gitignore`, `.env.example`, `compose.yaml`, `prisma.config.ts`, `prisma/schema.prisma`, `prisma/seed.ts`, `prisma/data/cards.json`, `prisma/migrations/`, `shared/types/game.ts`, `server/utils/prisma.ts`.

**Interfaces:** exports `UserState { id: string; boostersCount: number; serverNow: number; nextBoosterAt: number }`, `CardDefinition { id: string; name: string; description: string; imageUrl: string }`, `OwnedCard { id: string; cardId: string; isHolographic: boolean; acquiredAt: string; pendingGiftId: string | null }`, `CollectionResponse { cards: CardDefinition[]; items: OwnedCard[]; user: UserState }`, `BoosterResponse { cards: OwnedCard[]; user: UserState }`, `GiftState { id: string; status: 'PENDING' | 'CLAIMED' }`; singleton `prisma` côté serveur.

- [x] Initialiser Nuxt 4 et installer Nuxt UI/Tailwind, Prisma avec support PostgreSQL, outils qualité et test. Vérifier les versions et API dans leurs documentations officielles.
- [x] Définir les modèles de la spec, UUID, relations et index. Ajouter les contraintes SQL de stock 0–5 et l'index unique partiel de Gift sur collectionId WHERE status = PENDING.
- [x] Générer le client Prisma et la migration; configurer PostgreSQL local et variables d'environnement.
- [x] Implémenter le seed idempotent par upsert, avec au moins trois invités de démonstration identifiés, et documenter leur remplacement.
- [x] Vérifier `prisma validate`, migration sur base locale et deux exécutions du seed : aucune duplication de Card.
- [x] Commit du socle et du schéma.

## Task 2: Identité, régénération et ouverture

**Files:** `server/utils/auth.ts`, `server/utils/game.ts`, `server/utils/transactions.ts`, `server/api/user.get.ts`, `server/api/collection.get.ts`, `server/api/boosters/open.post.ts`, `tests/unit/game.test.ts`, `tests/integration/boosters.test.ts`.

**Interfaces:** `requireUserId(event: H3Event): string`; `regenerateBoosters(stock: number, lastHour: number, now: number): { boostersCount: number; lastClaimedHour: number }`; `drawBooster(cards: CardDefinition[], random: () => number): { cardId: string; isHolographic: boolean }[]`. Les API produisent les types de Task 1. Transactions verrouillent l'utilisateur avant régénération et mutations; retry borné seulement en cas de conflit transactionnel annulé.

- [x] Écrire les tests de création à 5, absence de recharge dans une heure, recharge au passage exact, plusieurs heures plafonnées, aucun ajout si horloge recule. Faire échouer les tests avant implémentation.
- [x] Implémenter validation UUID et régénération centralisée sur chaque requête authentifiée. Conserver une heure de référence monotone si l'horloge serveur recule.
- [x] Tester le tirage avec aléatoire contrôlé : 3 identités distinctes, deux premières normales, troisième holo si tirage < 0.25, normale à 0.25; plusieurs ouvertures réutilisent les identités sans épuisement.
- [x] Implémenter le tirage uniforme sans remise dans un booster et l'ouverture atomique avec décrément et création de 3 Collection. GET collection inclut tous les invités et les exemplaires du joueur.
- [x] Tester sur PostgreSQL : headers absents/invalides rejetés, six ouvertures simultanées avec cinq boosters donnent cinq succès et quinze exemplaires, aucun stock négatif. Un échec de création annule la consommation.
- [x] Exécuter les tests unitaires et d'intégration puis commit.

## Task 3: Dons transactionnels

**Files:** `server/api/gifts/index.post.ts`, `server/api/gifts/[id].get.ts`, `server/api/gifts/[id]/claim.post.ts`, `server/utils/gifts.ts`, `tests/integration/gifts.test.ts`.

**Interfaces:** POST gifts reçoit `{ collectionId: string }`, retourne GiftState; GET réservé au donneur retourne GiftState; POST claim retourne `{ card: OwnedCard; user: UserState; alreadyClaimed: boolean }`. Chaque API valide UUID et régénère le demandeur.

- [x] Écrire des tests échouant pour propriété étrangère, don à soi-même, token inexistant et créations simultanées d'un don pour le même exemplaire.
- [x] Implémenter création/réutilisation de Gift PENDING avec verrouillage d'exemplaire; vérifier le propriétaire sur le serveur.
- [x] Écrire le test de deux destinataires simultanés : un succès, un conflit, exactement un transfert. Tester répétition par propriétaire courant et ancien lien après nouveau transfert.
- [x] Implémenter la réclamation transactionnelle en verrouillant l'exemplaire puis relisant Gift et propriété; les opérations sur un même exemplaire suivent le même ordre de verrouillage. Réponse idempotente sans transfert pour CLAIMED détenu par demandeur; sinon conflit.
- [x] Vérifier les tests sur PostgreSQL et commit.

## Task 4: Interface mobile et révélation manuelle

**Files:** `app/app.vue`, `app/assets/css/main.css`, `app/plugins/identity.client.ts`, `app/composables/useUser.ts`, `app/composables/useCollection.ts`, `app/composables/useCountdown.ts`, `app/components/BoosterPack.vue`, `app/components/GameCard.vue`, `app/components/BoosterReveal.vue`, `app/components/BottomNavigation.vue`, `app/pages/index.vue`, `app/pages/collection.vue`, `public/images/ak-monogramme.png`, `tests/unit/countdown.test.ts`, `tests/components/BoosterReveal.test.ts`.

**Interfaces:** `useUser()` expose `user`, `ready`, `refresh()` et `api<T>(path: string, options?): Promise<T>` avec header UUID, sans retry automatique des mutations; `useCollection()` expose `collection` et `refresh()`; `useCountdown()` expose `formatted` à partir du UserState et de l'heure serveur. `BoosterReveal` reçoit `cards: OwnedCard[]`, résout les définitions depuis useCollection et émet `close` après Terminer.

- [x] Créer le plugin client d'identité avant les requêtes. Afficher une erreur explicite si le stockage local est inaccessible.
- [x] Implémenter composables et synchronisation à l'heure pile, au retour visible et après mutations. Nettoyer timers et écouteurs. Tester le format HH:MM:SS, 00:00:00 à 5 et le décalage d'horloge client.
- [x] Construire le thème sombre, navigation tactile et paquet CSS; déplacer le monogramme dans public/images.
- [x] Tester le composant de révélation : premier personnage visible immédiatement, une seule avance par clic ensuite, pas d'avance après écoulement du temps, ordre API conservé, Terminer après carte 3.
- [x] Implémenter la révélation et les vues accueil/collection avec états de chargement et erreurs; verrouiller le bouton d'ouverture pendant la requête. Les cartes obtenues restent disponibles même si la révélation est fermée tôt.
- [x] Vérifier les tests et les vues à 360 px et 390 px, navigation clavier et réduction des animations; commit.

## Task 5: QR, scan, réclamation et livraison

**Files:** `app/composables/useGift.ts`, `app/components/GiftModal.vue`, `app/pages/scan.vue`, `app/pages/claim.vue`, `app/utils/claimUrl.ts`, `tests/unit/claimUrl.test.ts`, `tests/components/GiftModal.test.ts`, `README.md`.

**Interfaces:** `useGift()` expose `create(collectionId)`, `gift`, `qrUrl`, `startPolling()` et `stopPolling()`; `parseClaimUrl(value: string, origin: string): string | null` valide origine, chemin /claim et token UUID.

- [x] Tester parseClaimUrl avec origine valide, origine externe, chemin différent, token absent/invalide; implémenter son parseur.
- [x] Implémenter sélection d'exemplaire et modal Nuxt UI, génération QR locale, polling toutes les 2500 ms sans chevauchement et arrêt à fermeture/CLAIMED. Tester nettoyage du timer et notification unique.
- [x] Implémenter scan via import client de html5-qrcode, activation par bouton Nuxt UI, rejet des liens externes, arrêt de caméra au succès et à la sortie. Tester l'erreur de permission par simulation.
- [x] Implémenter claim automatique après identité prête, redirection collection et toast; afficher l'erreur et navigation de secours en cas d'échec. Aucun transfert déclenché par GET.
- [x] Documenter installation, variables, PostgreSQL, migration/seed, données invités, démarrage et limite d'accès distant GitHub.
- [x] Exécuter formatage, lint, typecheck, tests unitaires/composants/intégration et build; consigner résultats et limites de test caméra. Tester le parcours de don avec deux identités distinctes.
- [x] Vérifier le diff final, commit, puis fournir les instructions de démarrage et l'état de liaison GitHub. Aucun push forcé.
