import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import prerenderPages from './scripts/prerender-plugin.js'

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
    plugins: [
        react(),
        tailwindcss(),
        // Writes each page's HTML into the build so search engines can read it without running scripts
        prerenderPages(),
    ],
    // The pre-render build runs in Node, where these packages are not bundled, so it gets no chunk rules
    build: isSsrBuild ? {} : {
        rollupOptions: {
            output: {
                // three.js only loads with the 3D phone chunk; React and framer-motion cache separately from app code
                manualChunks: {
                    'vendor-react': ['react', 'react-dom', 'react-router-dom'],
                    'vendor-motion': ['framer-motion'],
                    'vendor-three': ['three'],
                },
            },
        },
    },
}))
