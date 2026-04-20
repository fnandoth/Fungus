import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: '.vite/build',
    sourcemap: true,
    lib: {
      entry: 'src/main/main.ts',
      formats: ['cjs'],
      fileName: () => 'main.js',
    },
    rollupOptions: {
      external: [
        'electron',
        'path',
        'fs',
        'crypto',
        'os',
        'child_process',
        'events',
        'stream',
        'better-sqlite3',
        'music-metadata',
        'chokidar',
        'ffmpeg-static',
      ],
    },
  },
});
