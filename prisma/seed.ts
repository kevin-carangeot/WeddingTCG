import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import { prisma } from '../server/utils/prisma'
import { z } from 'zod'
const schema = z
  .array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      description: z.string(),
      imageUrl: z.string().min(1),
    }),
  )
  .min(3)
try {
  const cards = schema.parse(
    JSON.parse(
      await readFile(new URL('./data/cards.json', import.meta.url), 'utf8'),
    ),
  )
  if (new Set(cards.map((card) => card.id)).size !== cards.length)
    throw new Error('Les identifiants des invités doivent être uniques.')
  await prisma.$transaction(
    cards.map((card) =>
      prisma.card.upsert({
        where: { id: card.id },
        create: card,
        update: card,
      }),
    ),
  )
  console.log(`${cards.length} cartes synchronisées.`)
} finally {
  await prisma.$disconnect()
}
