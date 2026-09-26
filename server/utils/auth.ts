import { createError, getHeader, type H3Event } from 'h3'
import { z } from 'zod'
export function validUuid(value: unknown): string {
  const result = z.uuid().safeParse(value)
  if (!result.success)
    throw createError({
      statusCode: 400,
      statusMessage: 'Identifiant invalide.',
    })
  return result.data
}
export function requireUserId(event: H3Event): string {
  const value = getHeader(event, 'x-user-id')
  if (!value || !z.uuid().safeParse(value).success)
    throw createError({
      statusCode: 401,
      statusMessage: 'Identité de jeu manquante ou invalide.',
    })
  return value
}
