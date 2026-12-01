import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const isDesktopBuild = mode === 'desktop'

  return {
    plugins: [react(), tailwindcss()],
    base: isDesktopBuild ? './' : '/',
    build: isDesktopBuild ? { outDir: 'dist-desktop', emptyOutDir: true } : {},
  }
})
