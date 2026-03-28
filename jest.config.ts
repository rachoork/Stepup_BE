import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: ['<rootDir>/src/**/*.spec.ts'],
  collectCoverage: true,
  collectCoverageFrom: [
    'src/modules/**/*.service.ts',
    'src/modules/health/health.controller.ts',
    '!src/**/*.module.ts',
    '!src/**/*.entity.ts',
    // Integration-heavy: PG + seed scripts; covered via dedicated import scripts / staging tests.
    '!src/modules/admin/question-bank-import.service.ts',
  ],
  coverageDirectory: 'coverage',
  coverageThreshold: {
    global: {
      // Branch coverage stays lower: many services use defensive guards and TypeORM branches.
      branches: 68,
      functions: 90,
      lines: 90,
      statements: 90,
    },
  },
};

export default config;
