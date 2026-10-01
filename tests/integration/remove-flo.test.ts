// @vitest-environment node
import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { Client } from 'pg'
import { expect, it } from 'vitest'

it('removes Flo and associated collections and gifts without touching other cards', async () => {
  const client = new Client({
    connectionString:
      process.env.DATABASE_POSTGRES_URL || process.env.DATABASE_URL,
  })
  const userId = randomUUID()
  const otherCardId = `test-card-${randomUUID()}`
  const floCollectionId = randomUUID()
  const otherCollectionId = randomUUID()
  const giftId = randomUUID()
  const migration = await readFile(
    new URL(
      '../../prisma/migrations/20261001170000_remove_flo_card/migration.sql',
      import.meta.url,
    ),
    'utf8',
  )

  await client.connect()
  try {
    await client.query('BEGIN')
    await client.query(
      'INSERT INTO "User" ("id", "lastClaimedInterval") VALUES ($1, 0)',
      [userId],
    )
    await client.query(
      'INSERT INTO "Card" ("id", "name", "description", "imageUrl") VALUES ($1, $2, $3, $4), ($5, $6, $7, $8)',
      ['guest-flo', 'Flo', '', '', otherCardId, 'Other', '', ''],
    )
    await client.query(
      'INSERT INTO "Collection" ("id", "userId", "cardId") VALUES ($1, $2, $3), ($4, $2, $5)',
      [floCollectionId, userId, 'guest-flo', otherCollectionId, otherCardId],
    )
    await client.query(
      'INSERT INTO "Gift" ("id", "collectionId", "giverId") VALUES ($1, $2, $3)',
      [giftId, floCollectionId, userId],
    )

    await client.query(migration)

    const cards = await client.query<{ id: string }>(
      'SELECT "id" FROM "Card" WHERE "id" IN ($1, $2)',
      ['guest-flo', otherCardId],
    )
    expect(cards.rows.map((card) => card.id)).toEqual([otherCardId])
    const collections = await client.query<{ id: string }>(
      'SELECT "id" FROM "Collection" WHERE "userId" = $1',
      [userId],
    )
    expect(collections.rows.map((collection) => collection.id)).toEqual([
      otherCollectionId,
    ])
    const gifts = await client.query(
      'SELECT "id" FROM "Gift" WHERE "id" = $1',
      [giftId],
    )
    expect(gifts.rows).toHaveLength(0)
  } finally {
    await client.query('ROLLBACK')
    await client.end()
  }
})
