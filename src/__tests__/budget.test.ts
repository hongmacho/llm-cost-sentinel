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
  CREATE TABLE IF NOT EXISTS budget_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project TEXT NOT NULL, limit_usd REAL NOT NULL,
    period TEXT NOT NULL DEFAULT 'month',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(project, period)
  );
`);

jest.mock('../utils/db.js', () => ({
  getDb: jest.fn().mockReturnValue(testDb),
  closeDb: jest.fn(),
}));

import { setBudget, deleteBudget, getAllBudgets, checkAllBudgets } from '../services/budget.js';

describe('budget', () => {
  beforeEach(() => {
    testDb.exec('DELETE FROM budget_rules');
    testDb.exec('DELETE FROM usage_entries');
  });

  describe('setBudget / getAllBudgets', () => {
    it('sets and retrieves a budget', () => {
      setBudget('myapp', 10.0, 'month');
      const budgets = getAllBudgets();
      expect(budgets).toHaveLength(1);
      expect(budgets[0]?.project).toBe('myapp');
      expect(budgets[0]?.limitUsd).toBe(10.0);
      expect(budgets[0]?.period).toBe('month');
    });

    it('replaces existing budget for same project+period', () => {
      setBudget('myapp', 10.0, 'month');
      setBudget('myapp', 25.0, 'month');
      const budgets = getAllBudgets();
      expect(budgets).toHaveLength(1);
      expect(budgets[0]?.limitUsd).toBe(25.0);
    });

    it('allows different periods for same project', () => {
      setBudget('myapp', 5.0, 'day');
      setBudget('myapp', 50.0, 'month');
      expect(getAllBudgets()).toHaveLength(2);
    });
  });

  describe('deleteBudget', () => {
    it('deletes budget and returns true', () => {
      setBudget('proj', 20.0, 'week');
      expect(deleteBudget('proj', 'week')).toBe(true);
      expect(getAllBudgets()).toHaveLength(0);
    });

    it('returns false when budget not found', () => {
      expect(deleteBudget('nonexistent', 'month')).toBe(false);
    });
  });

  describe('checkAllBudgets', () => {
    it('returns status with zero spend', () => {
      setBudget('clean-project', 100.0, 'month');
      const statuses = checkAllBudgets();
      expect(statuses).toHaveLength(1);
      const s = statuses[0]!;
      expect(s.spentUsd).toBe(0);
      expect(s.exceeded).toBe(false);
      expect(s.percentUsed).toBe(0);
    });

    it('detects exceeded budget', () => {
      setBudget('overbudget-proj', 0.0001, 'month');
      // Insert a usage entry directly
      testDb.prepare(
        'INSERT INTO usage_entries (provider, model, input_tokens, output_tokens, cost_usd, project) VALUES (?, ?, ?, ?, ?, ?)'
      ).run('anthropic', 'claude-sonnet-4-6', 1000, 500, 1.0, 'overbudget-proj');

      const statuses = checkAllBudgets();
      const s = statuses.find((x) => x.project === 'overbudget-proj');
      expect(s?.exceeded).toBe(true);
    });
  });
});
