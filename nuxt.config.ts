export default defineNuxtConfig({
  compatibilityDate: '2026-09-01',
  modules: ['@nuxt/ui', '@nuxt/eslint'],
  css: ['~/assets/css/main.css'],
  ssr: false,
  colorMode: { preference: 'dark', fallback: 'dark' },
  typescript: { strict: true },
  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      title: 'A & K - La collection des invités',
      link: [{ rel: 'icon', type: 'image/png', href: '/images/ak-monogramme.png' }],
      meta: [
        {
          name: 'viewport',
          content: 'width=device-width, initial-scale=1, viewport-fit=cover',
        },
      ],
    },
  },
})
