import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    // Rules tests share one emulator, so run test files one at a time.
    fileParallelism: false,
    testTimeout: 15000,
  },
});
