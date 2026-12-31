import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { chatApi } from './server/chat.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), chatApi(loadEnv(mode, import.meta.dirname, 'OPENAI_'))],
}))
