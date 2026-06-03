import { Command } from 'commander';
import chalk from 'chalk';
import Table from 'cli-table3';
import { getCostSummary, getRecentEntries } from '../services/tracker.js';

export function createReportCommand(): Command {
  return new Command('report')
    .description('Show cost breakdown by project')
    .option('--project <name>', 'Filter by project')
    .option('--since <date>', 'Filter entries since date (ISO format)')
    .option('--recent', 'Show recent raw entries instead of summary')
    .option('--limit <n>', 'Number of recent entries to show', parseInt)
    .action((opts: { project?: string; since?: string; recent?: boolean; limit?: number }) => {
      if (opts.recent) {
        const entries = getRecentEntries(opts.limit ?? 20, opts.project);
        if (entries.length === 0) {
          console.log(chalk.dim('  No entries found'));
          return;
        }
        const table = new Table({
          head: [chalk.bold('#'), chalk.bold('Provider/Model'), chalk.bold('Tokens'), chalk.bold('Cost'), chalk.bold('Project'), chalk.bold('Date')],
          style: { head: [], border: [] },
        });
        for (const e of entries) {
          table.push([
            chalk.dim(String(e.id)),
            chalk.white(`${e.provider}/${e.model}`),
            chalk.cyan(`${e.inputTokens}+${e.outputTokens}`),
            chalk.yellow(`$${e.costUsd.toFixed(6)}`),
            chalk.blue(e.project),
            chalk.dim(e.createdAt.slice(0, 16)),
          ]);
        }
        console.log(table.toString());
        return;
      }

      const summaries = getCostSummary(opts.project, opts.since);
      if (summaries.length === 0) {
        console.log(chalk.dim('  No usage data found'));
        return;
      }

      const table = new Table({
        head: [chalk.bold('Project'), chalk.bold('Total Cost'), chalk.bold('Calls'), chalk.bold('Input Tokens'), chalk.bold('Output Tokens')],
        style: { head: [], border: [] },
      });

      let grandTotal = 0;
      for (const s of summaries) {
        grandTotal += s.totalCostUsd;
        table.push([
          chalk.blue(s.project),
          chalk.yellow(`$${s.totalCostUsd.toFixed(4)}`),
          chalk.gray(String(s.callCount)),
          chalk.dim(s.totalInputTokens.toLocaleString()),
          chalk.dim(s.totalOutputTokens.toLocaleString()),
        ]);
      }

      console.log(chalk.bold('\n  LLM Cost Report\n'));
      console.log(table.toString());
      console.log(chalk.dim(`\n  Grand total: `) + chalk.yellow(`$${grandTotal.toFixed(4)}\n`));
    });
}
