import { defineConfig } from 'vite'

function getBasePath() {
  const configured = process.env.VITE_BASE_PATH
  if (configured) return configured.endsWith('/') ? configured : `${configured}/`

  const repository = process.env.GITHUB_REPOSITORY?.split('/')[1]
  return process.env.GITHUB_ACTIONS === 'true' && repository ? `/${repository}/` : '/'
}

export default defineConfig({
  base: getBasePath(),
})
