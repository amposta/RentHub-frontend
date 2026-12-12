import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const { VITE_API_BASE_URL = '' } = loadEnv(mode, process.cwd(), 'VITE_')
  if (mode === 'production' && !VITE_API_BASE_URL.startsWith('https://')) {
    throw new Error('Set VITE_API_BASE_URL to the HTTPS Render API URL before building for production.')
  }

  return {
    plugins: [react()],
    server: {
      port: 3000,
      strictPort: true,
      proxy: {
        '/api': {
          target: 'http://localhost:8000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
  }
})
