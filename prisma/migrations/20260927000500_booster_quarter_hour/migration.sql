-- Convert the existing hourly clock to quarter-hour intervals without resetting stock.
ALTER TABLE "User" RENAME COLUMN "lastClaimedHour" TO "lastClaimedInterval";
UPDATE "User" SET "lastClaimedInterval" = "lastClaimedInterval" * 4;
