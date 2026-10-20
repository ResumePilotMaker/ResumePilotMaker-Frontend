import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The web build keeps a root-absolute base, because the site is served from a
// server root. The desktop build is opened from file:// inside Electron, where
// "/assets/..." would resolve against the drive root and every asset would
// 404. `--mode desktop` switches the base to relative and writes to its own
// folder so a desktop build never overwrites the web one.
export default defineConfig(({ mode }) => {
  const isDesktopBuild = mode === 'desktop'

  return {
    plugins: [react(), tailwindcss()],
    base: isDesktopBuild ? './' : '/',
    build: isDesktopBuild ? { outDir: 'dist-desktop', emptyOutDir: true } : {},
  }
})
