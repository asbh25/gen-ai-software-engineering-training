import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Only the project's own tests, not copies kept under logs/.
  test: { include: ['tests/**/*.test.ts'] },
});
