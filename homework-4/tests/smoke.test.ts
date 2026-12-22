import { expect, test } from 'vitest';
import { appName } from '../src/index.js';

test('the toolchain runs TypeScript tests', () => {
  expect(appName).toBe('homework-4-sample-app');
});
