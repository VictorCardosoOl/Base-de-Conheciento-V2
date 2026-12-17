/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  packageManager: 'npm',
  reporters: ['html', 'clear-text', 'progress', 'json'],
  testRunner: 'vitest',
  vitest: {
    configFile: 'vitest.config.ts',
  },
  coverageAnalysis: 'perTest',
  mutate: [
    'src/features/institutional/utils/sstCalculations.ts',
    'src/features/articles/sanitize-html.ts',
    'src/lib/security-headers.ts',
    'src/features/auth/redirect.ts',
    'src/features/auth/return-guard.ts',
    'src/features/auth/config.ts',
    'src/proxy.ts',
  ],
  thresholds: {
    high: 85,
    low: 70,
    break: 65,
  },
  concurrency: 2,
  timeoutMS: 15000,
};

export default config;
