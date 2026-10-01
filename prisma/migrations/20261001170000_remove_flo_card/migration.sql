-- Retire Flo, including copies already collected and pending gifts.
DELETE FROM "Gift"
WHERE "collectionId" IN (
  SELECT "id" FROM "Collection" WHERE "cardId" = 'guest-flo'
);
DELETE FROM "Collection" WHERE "cardId" = 'guest-flo';
DELETE FROM "Card" WHERE "id" = 'guest-flo';
