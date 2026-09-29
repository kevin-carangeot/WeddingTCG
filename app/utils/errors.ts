const gameMessages = new Set([
  'Aucun paquet disponible pour le moment.',
  'Le jeu est en cours de préparation.',
  'Cette carte ne vous appartient pas.',
  'Ce don est introuvable.',
  'Ce don a déjà été récupéré.',
  'Scannez ce QR avec le téléphone d’un autre invité.',
  'Cette carte n’est plus disponible.',
  'Identifiant invalide.',
  'Identité de jeu manquante ou invalide.',
])

export function errorMessage(error: unknown): string {
  const e = error as {
    statusCode?: number
    status?: number
    data?: { statusCode?: number; statusMessage?: string }
  } | null
  const message = e?.data?.statusMessage
  if (message && gameMessages.has(message)) return message
  const status = e?.statusCode ?? e?.status ?? e?.data?.statusCode
  if (status && status >= 500)
    return 'Le jeu est momentanément indisponible. Réessayez dans un instant.'
  if (status === 429)
    return 'Un peu de patience… Réessayez dans quelques instants.'
  if (status || message)
    return 'Une petite interruption est survenue. Réessayez dans un instant.'
  return 'La connexion a été interrompue. Vérifiez votre connexion, puis réessayez.'
}
