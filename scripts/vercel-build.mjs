import { spawnSync } from 'node:child_process'

function run(script, args) {
  const result = spawnSync(process.execPath, [script, ...args], {
    stdio: 'inherit',
    env: process.env,
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

// Preview databases are initialized separately; never migrate production from a preview.
if (process.env.VERCEL_ENV === 'production') {
  run('node_modules/prisma/build/index.js', ['migrate', 'deploy'])
  run('node_modules/prisma/build/index.js', ['db', 'seed'])
}
run('node_modules/nuxt/bin/nuxt.mjs', ['build'])
