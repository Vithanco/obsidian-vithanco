// The built main.js inside a real Obsidian, in the light and dark theme. It needs
// a desktop Obsidian install and opens a window, so CI cannot run it: `just smoke`.

import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  workers: 1,
  reporter: 'list',
  outputDir: '../test-results',
  timeout: 180_000,
  expect: { timeout: 30_000 },
});
