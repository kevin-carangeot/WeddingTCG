ALTER TABLE "User" ADD CONSTRAINT "boosters_range" CHECK ("boostersCount" BETWEEN 0 AND 5);
CREATE UNIQUE INDEX "Gift_one_pending_per_collection" ON "Gift" ("collectionId") WHERE status = 'PENDING';
