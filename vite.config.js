import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
    build: {
        manifest: 'manifest.json',
    },
    server: {
        host: '0.0.0.0',
        hmr: {
            host: 'localhost',
        },
    },
    esbuild: {
        drop: mode === 'production' ? ['debugger'] : [],
        pure: mode === 'production' ? ['console.log', 'console.debug', 'console.info', 'console.trace', 'console.warn'] : [],
    },
    plugins: [
        laravel({
            input: [
                'resources/css/app.css',
                'resources/js/app.js',
                'resources/js/appV2.jsx',
                'resources/js/video/main.js',
                'resources/js/video/pro-main.js',
                'resources/js/liberacao/main.js',
                'resources/css/liberacao.css',
                'resources/css/hitmaker.css'
            ],
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
}));
