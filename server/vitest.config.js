import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      NODE_ENV: 'test',
      DEMO_MODE: 'true',
      JWT_SECRET: 'test-secret-test-secret-test-secret',
      DEMO_ADMIN_EMAIL: 'owner@test.dev',
    },
    globalSetup: './tests/globalSetup.js',
    hookTimeout: 30000,
  },
});
