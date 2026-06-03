import { Command } from 'commander';
import chalk from 'chalk';
import Table from 'cli-table3';
import { setBudget, deleteBudget, checkAllBudgets } from '../services/budget.js';

export function createBudgetCommand(): Command {
  const budget = new Command('budget').description('Manage per-project cost budgets');

  budget
    .command('set <project> <limitUsd>')
    .description('Set a cost budget for a project')
    .option('--period <period>', 'Budget period: day | week | month', 'month')
    .action((project: string, limitUsdStr: string, opts: { period: string }) => {
      const limitUsd = parseFloat(limitUsdStr);
      if (isNaN(limitUsd) || limitUsd <= 0) {
        console.error(chalk.red('✗ limit must be a positive number'));
        process.exit(1);
      }
      const period = opts.period as 'day' | 'week' | 'month';
      setBudget(project, limitUsd, period);
      console.log(chalk.green(`✓ Budget set: ${chalk.blue(project)} — $${limitUsd} per ${period}`));
    });

  budget
    .command('delete <project>')
    .description('Remove budget for a project')
    .option('--period <period>', 'Budget period: day | week | month', 'month')
    .action((project: string, opts: { period: string }) => {
      const removed = deleteBudget(project, opts.period as 'day' | 'week' | 'month');
      if (removed) {
        console.log(chalk.green(`✓ Budget removed for ${project} (${opts.period})`));
      } else {
        console.log(chalk.yellow(`  No budget found for ${project} (${opts.period})`));
      }
    });

  budget
    .command('check')
    .description('Check all budget statuses')
    .action(() => {
      const statuses = checkAllBudgets();
      if (statuses.length === 0) {
        console.log(chalk.dim('  No budgets configured. Run: sentinel budget set <project> <limit>'));
        return;
      }

      const table = new Table({
        head: [chalk.bold('Project'), chalk.bold('Period'), chalk.bold('Limit'), chalk.bold('Spent'), chalk.bold('Remaining'), chalk.bold('%')],
        style: { head: [], border: [] },
      });

      let anyExceeded = false;
      for (const s of statuses) {
        const pct = `${s.percentUsed}%`;
        const pctColored = s.exceeded
          ? chalk.red(pct)
          : s.percentUsed >= 80 ? chalk.yellow(pct) : chalk.green(pct);

        table.push([
          s.exceeded ? chalk.red(s.project) : chalk.blue(s.project),
          chalk.dim(s.period),
          chalk.dim(`$${s.limitUsd.toFixed(2)}`),
          chalk.yellow(`$${s.spentUsd.toFixed(4)}`),
          s.exceeded ? chalk.red(`$${s.remainingUsd.toFixed(4)}`) : chalk.green(`$${s.remainingUsd.toFixed(4)}`),
          pctColored,
        ]);
        if (s.exceeded) anyExceeded = true;
      }

      console.log(table.toString());
      if (anyExceeded) {
        console.log(chalk.red('\n  ⚠ One or more budgets exceeded!\n'));
        process.exit(1);
      }
    });

  return budget;
}
