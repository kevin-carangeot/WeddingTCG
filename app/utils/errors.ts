export function errorMessage(error: unknown): string {
  const e = error as { data?: { statusMessage?: string }; message?: string }
  return (
    e?.data?.statusMessage ??
    'La connexion a été interrompue. Réessayez dans un instant.'
  )
}
