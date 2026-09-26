# Vérification — 26 septembre 2026

## Résultats

- `prisma validate`, génération du client, migrations PostgreSQL et seed exécuté deux fois : réussis.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` : réussis.
- `pnpm test` : 17 tests réussis dans 9 fichiers. Les tests d'intégration utilisent PostgreSQL 17 local.
- Serveur de production testé par HTTP : six endpoints protégés sans header, stock initial, ouverture de trois identités différentes, création du don, refus du don à soi-même, réclamation par une deuxième identité, collection du destinataire, disparition chez le donneur et statut CLAIMED.
- Interface inspectée à 390 px et 360 px : accueil avec monogramme, collection avec quantités et cartes verrouillées, QR de don, scanner et erreur de token invalide.
- La révélation sans avance automatique, le polling à 2500 ms, son nettoyage et le refus de caméra sont couverts par les tests de composants.

## Revue indépendante

Une revue en lecture seule a signalé une course lors de la création concurrente d'un joueur inconnu. Un test de quinze premières requêtes simultanées a reproduit cinq échecs avant correction. La création utilise maintenant `createMany` avec `skipDuplicates`, avant le verrouillage du joueur : le test réussit. Le jeu complet de tests et le build ont été relancés après correction. Aucun autre défaut actionable n'a été signalé.

## Décisions d'exécution

- Travail dans le dossier existant sur `feat/wedding-tcg` pour préserver le monogramme fourni et rendre le résultat directement accessible. Le coût est l'absence d'isolation par worktree; aucun fichier de l'utilisateur n'a été écrasé.
- pnpm, TypeScript 5 et ESLint 9 employés pour la compatibilité de la chaîne Nuxt installée. Un changement de version majeure nécessitera de relancer les contrôles.
- Les transactions PostgreSQL utilisent des verrouillages de lignes en isolation READ COMMITTED; aucun retry automatique des mutations n'est ajouté, afin d'éviter de doubler une ouverture après une réponse réseau perdue.
- Les icônes Lucide sont intégrées au bundle pour éviter une dépendance à un service externe au chargement de l'interface.

## Limites pratiques

Les données des huit invités sont des exemples, à remplacer avant l'événement. La lecture physique d'un QR et les permissions caméra doivent encore être testées sur deux téléphones via HTTPS. Les refus et la fermeture tardive de la caméra ont été simulés en test.

`origin` est configuré vers le dépôt GitHub fourni. L'accès HTTPS distant échoue faute d'authentification Git disponible; aucun push, PR, merge ou déploiement n'a été effectué.
