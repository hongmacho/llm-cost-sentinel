import { getDb } from '../utils/db.js';
import { calculateCost } from '../utils/pricing.js';
import type { UsageEntry, Provider, CostSummary } from '../types/index.js';

export interface LogOptions {
  provider: Provider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  project?: string;
  note?: string;
  costUsd?: number;
}

export function logUsage(opts: LogOptions): UsageEntry {
  const db = getDb();
  const cost = opts.costUsd ?? calculateCost(opts.provider, opts.model, opts.inputTokens, opts.outputTokens);
  const project = opts.project ?? 'default';
  const note = opts.note ?? '';

  const result = db.prepare(`
    INSERT INTO usage_entries (provider, model, input_tokens, output_tokens, cost_usd, project, note)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(opts.provider, opts.model, opts.inputTokens, opts.outputTokens, cost, project, note) as { lastInsertRowid: number };

  return getEntryById(result.lastInsertRowid)!;
}

export function getEntryById(id: number): UsageEntry | undefined {
  const db = getDb();
  const row = db.prepare(
    'SELECT id, provider, model, input_tokens as inputTokens, output_tokens as outputTokens, cost_usd as costUsd, project, note, created_at as createdAt FROM usage_entries WHERE id = ?'
  ).get(id) as UsageEntry | undefined;
  return row;
}

export function getCostSummary(project?: string, since?: string): ReadonlyArray<CostSummary> {
  const db = getDb();
  let sql = `
    SELECT project,
           SUM(cost_usd)      as totalCostUsd,
           SUM(input_tokens)  as totalInputTokens,
           SUM(output_tokens) as totalOutputTokens,
           COUNT(*)           as callCount
    FROM usage_entries
    WHERE 1=1
  `;
  const params: (string | number)[] = [];

  if (project) {
    sql += ' AND project = ?';
    params.push(project);
  }
  if (since) {
    sql += ' AND created_at >= ?';
    params.push(since);
  }
  sql += ' GROUP BY project ORDER BY totalCostUsd DESC';

  return db.prepare(sql).all(...params) as unknown as CostSummary[];
}

export function getRecentEntries(limit = 20, project?: string): ReadonlyArray<UsageEntry> {
  const db = getDb();
  const sql = project
    ? 'SELECT id, provider, model, input_tokens as inputTokens, output_tokens as outputTokens, cost_usd as costUsd, project, note, created_at as createdAt FROM usage_entries WHERE project = ? ORDER BY id DESC LIMIT ?'
    : 'SELECT id, provider, model, input_tokens as inputTokens, output_tokens as outputTokens, cost_usd as costUsd, project, note, created_at as createdAt FROM usage_entries ORDER BY id DESC LIMIT ?';
  const params = project ? [project, limit] : [limit];
  return db.prepare(sql).all(...params) as unknown as UsageEntry[];
}

export function getTotalSpent(project: string, since: string): number {
  const db = getDb();
  const row = db.prepare(
    'SELECT COALESCE(SUM(cost_usd), 0) as total FROM usage_entries WHERE project = ? AND created_at >= ?'
  ).get(project, since) as { total: number };
  return row.total;
}
