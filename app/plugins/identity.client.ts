export default defineNuxtPlugin(() => {
  const identity = useState<string | null>('identity', () => null)
  const error = useState<string | null>('identity-error', () => null)
  try {
    let id = localStorage.getItem('wedding-tcg-id')
    if (
      !id ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        id,
      )
    ) {
      id = crypto.randomUUID()
      localStorage.setItem('wedding-tcg-id', id)
    }
    identity.value = id
  } catch {
    error.value =
      'Activez le stockage du navigateur pour conserver votre collection sur ce téléphone.'
  }
})
