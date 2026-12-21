import { defineConfig } from 'vitest/config';
// fileParallelism is off because several test files build the site in a temp copy that shares node_modules (Vite's dependency cache) through a symlink; two builds at once break it.
export default defineConfig({ test: { include: ['tests/**/*.test.ts', 'eval/**/*.test.ts', 'scripts/**/*.test.ts', 'src/**/*.test.ts'], testTimeout: 30000, fileParallelism: false } });
