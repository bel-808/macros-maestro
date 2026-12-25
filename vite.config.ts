import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // Relative paths let the same build run from any address, including previews.
  base: './',
  test: { include: ['tests/**/*.test.ts'] },
})
