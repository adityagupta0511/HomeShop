import {fileURLToPath} from 'node:url'
import {defineConfig, loadEnv} from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({mode})=>{
  const env=loadEnv(mode,fileURLToPath(new URL('./',import.meta.url)), 'HOMESHOP_')
  const proxy={'/api':env.HOMESHOP_API_PROXY_TARGET || 'http://127.0.0.1:3001'}
  return {
    plugins:[react(),tailwindcss()],
    resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},
    server:{proxy},
    preview:{proxy},
  }
})
