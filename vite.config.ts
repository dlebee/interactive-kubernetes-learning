import { defineConfig } from 'vite'

// Relative base: the app uses hash routing (#/pod), so the build works on
// GitHub Pages (/<repo>/), a custom domain, or any static host without changes.
export default defineConfig({
  base: './',
})
