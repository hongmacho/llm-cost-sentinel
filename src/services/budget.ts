import { getDb } from '../utils/db.js';
import { getTotalSpent } from './tracker.js';
import type { BudgetRule, BudgetStatus } from '../types/index.js';

function periodStart(period: 'day' | 'week' | 'month'): string {
  const now = new Date();
  if (period === 'day') {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  }
  if (period === 'week') {
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(now.getFullYear(), now.getMonth(), diff).toISOString();
  }
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
}

export function setBudget(project: string, limitUsd: number, period: 'day' | 'week' | 'month'): void {
  const db = getDb();
  db.prepare(
    'INSERT OR REPLACE INTO budget_rules (project, limit_usd, period) VALUES (?, ?, ?)'
  ).run(project, limitUsd, period);
}

export function deleteBudget(project: string, period: 'day' | 'week' | 'month'): boolean {
  const db = getDb();
  const result = db.prepare(
    'DELETE FROM budget_rules WHERE project = ? AND period = ?'
  ).run(project, period) as { changes: number };
  return result.changes > 0;
}

export function getAllBudgets(): ReadonlyArray<BudgetRule> {
  const db = getDb();
  return db.prepare(
    'SELECT id, project, limit_usd as limitUsd, period, created_at as createdAt FROM budget_rules ORDER BY project'
  ).all() as unknown as BudgetRule[];
}

export function checkAllBudgets(): ReadonlyArray<BudgetStatus> {
  const rules = getAllBudgets();
  return rules.map((rule) => {
    const since = periodStart(rule.period);
    const spentUsd = getTotalSpent(rule.project, since);
    const remainingUsd = Math.max(0, rule.limitUsd - spentUsd);
    const percentUsed = rule.limitUsd > 0 ? Math.round((spentUsd / rule.limitUsd) * 100) : 0;
    return {
      project: rule.project,
      period: rule.period,
      limitUsd: rule.limitUsd,
      spentUsd: Math.round(spentUsd * 1_000_000) / 1_000_000,
      remainingUsd: Math.round(remainingUsd * 1_000_000) / 1_000_000,
      percentUsed,
      exceeded: spentUsd > rule.limitUsd,
    };
  });
}
