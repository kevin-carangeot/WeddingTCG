import { expect, it } from 'vitest'
import { errorMessage } from '../../app/utils/errors'

it('replaces internal server details with a useful French message', () => {
  expect(
    errorMessage({
      statusCode: 500,
      data: {
        statusMessage: 'Server Error',
        message: 'Database connection failed',
      },
    }),
  ).toBe('Le jeu est momentanément indisponible. Réessayez dans un instant.')
})

it('keeps the actionable messages provided by the game', () => {
  expect(
    errorMessage({ data: { statusMessage: 'Ce don a déjà été récupéré.' } }),
  ).toBe('Ce don a déjà été récupéré.')
})

it('does not expose unexpected technical messages', () => {
  expect(
    errorMessage({
      data: { statusMessage: 'Invalid prisma.user.findUnique()' },
    }),
  ).toBe('Une petite interruption est survenue. Réessayez dans un instant.')
})

it('explains a network failure without leaking the request URL', () => {
  expect(
    errorMessage(new Error('[GET] /api/collection: Failed to fetch')),
  ).toBe(
    'La connexion a été interrompue. Vérifiez votre connexion, puis réessayez.',
  )
})

it('handles missing errors and rate limits', () => {
  expect(errorMessage(null)).toBe(
    'La connexion a été interrompue. Vérifiez votre connexion, puis réessayez.',
  )
  expect(errorMessage({ data: { statusCode: 429 } })).toBe(
    'Un peu de patience… Réessayez dans quelques instants.',
  )
})
