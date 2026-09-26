import { z } from 'zod'
export function parseClaimUrl(value: string, origin: string): string | null {
  try {
    const url = new URL(value)
    if (url.origin !== origin || url.pathname !== '/claim') return null
    const token = url.searchParams.get('token')
    return z.uuid().safeParse(token).success ? token : null
  } catch {
    return null
  }
}
