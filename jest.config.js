module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/*.test.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.test.ts',
    '!src/index.ts',
    '!src/utils/db.ts',
  ],
  coverageThreshold: { global: { lines: 80 } },
  moduleNameMapper: { '^(\\.{1,2}/.+)\\.js$': '$1' },
};
