import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: {
    environment: 'node',
    include: [
      'tests/multiplayer/**/*.test.ts',
      'tests/unit/**/*.test.ts',
      'tests/integration/**/*.test.ts',
      'tests/simulation/**/*.test.ts',
    ],
    coverage: { reporter: ['text', 'json-summary'] },
  },
})
