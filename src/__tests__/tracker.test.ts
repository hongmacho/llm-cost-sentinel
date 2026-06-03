import { jest } from '@jest/globals';
import { DatabaseSync } from 'node:sqlite';

const testDb = new DatabaseSync(':memory:');
testDb.exec(`
  CREATE TABLE IF NOT EXISTS usage_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provider TEXT NOT NULL, model TEXT NOT NULL,
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    cost_usd REAL NOT NULL DEFAULT 0,
    project TEXT NOT NULL DEFAULT 'default',
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

jest.mock('../utils/db.js', () => ({
  getDb: jest.fn().mockReturnValue(testDb),
  closeDb: jest.fn(),
}));

import { logUsage, getCostSummary, getRecentEntries, getTotalSpent } from '../services/tracker.js';

describe('tracker', () => {
  beforeEach(() => testDb.exec('DELETE FROM usage_entries'));

  describe('logUsage', () => {
    it('logs a usage entry and returns it', () => {
      const entry = logUsage({
        provider: 'anthropic', model: 'claude-sonnet-4-6',
        inputTokens: 1000, outputTokens: 500, project: 'test-project',
      });
      expect(entry.id).toBeGreaterThan(0);
      expect(entry.provider).toBe('anthropic');
      expect(entry.model).toBe('claude-sonnet-4-6');
      expect(entry.project).toBe('test-project');
      expect(entry.costUsd).toBeGreaterThan(0);
    });

    it('uses provided cost override', () => {
      const entry = logUsage({
        provider: 'other', model: 'custom', inputTokens: 100, outputTokens: 100,
        costUsd: 0.005,
      });
      expect(entry.costUsd).toBe(0.005);
    });

    it('defaults project to "default"', () => {
      const entry = logUsage({ provider: 'openai', model: 'gpt-4o', inputTokens: 100, outputTokens: 50 });
      expect(entry.project).toBe('default');
    });
  });

  describe('getCostSummary', () => {
    it('returns summary grouped by project', () => {
      logUsage({ provider: 'anthropic', model: 'claude-haiku-4-5', inputTokens: 1000, outputTokens: 500, project: 'proj-a' });
      logUsage({ provider: 'anthropic', model: 'claude-haiku-4-5', inputTokens: 1000, outputTokens: 500, project: 'proj-b' });

      const summary = getCostSummary();
      expect(summary.length).toBe(2);
    });

    it('filters by project', () => {
      logUsage({ provider: 'openai', model: 'gpt-4o-mini', inputTokens: 1000, outputTokens: 500, project: 'proj-x' });
      logUsage({ provider: 'openai', model: 'gpt-4o-mini', inputTokens: 1000, outputTokens: 500, project: 'proj-y' });

      const summary = getCostSummary('proj-x');
      expect(summary.length).toBe(1);
      expect(summary[0]?.project).toBe('proj-x');
    });

    it('returns empty when no entries', () => {
      expect(getCostSummary()).toHaveLength(0);
    });
  });

  describe('getRecentEntries', () => {
    it('returns entries in reverse order', () => {
      logUsage({ provider: 'openai', model: 'gpt-4o', inputTokens: 100, outputTokens: 50, project: 'a' });
      logUsage({ provider: 'openai', model: 'gpt-4o', inputTokens: 200, outputTokens: 100, project: 'b' });
      const entries = getRecentEntries(10);
      expect(entries.length).toBe(2);
      expect(entries[0]?.project).toBe('b');
    });

    it('respects limit', () => {
      for (let i = 0; i < 5; i++) {
        logUsage({ provider: 'openai', model: 'gpt-4o-mini', inputTokens: 100, outputTokens: 50 });
      }
      expect(getRecentEntries(3)).toHaveLength(3);
    });
  });

  describe('getTotalSpent', () => {
    it('returns total cost for project since date', () => {
      logUsage({ provider: 'anthropic', model: 'claude-haiku-4-5', inputTokens: 1_000_000, outputTokens: 0, costUsd: 1.0, project: 'billing-test' });
      const total = getTotalSpent('billing-test', '2000-01-01');
      expect(total).toBeCloseTo(1.0, 4);
    });

    it('returns 0 for unknown project', () => {
      expect(getTotalSpent('nonexistent', '2000-01-01')).toBe(0);
    });
  });
});
