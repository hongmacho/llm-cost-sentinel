import { Command } from 'commander';
import chalk from 'chalk';
import Table from 'cli-table3';
import { getAllPricing } from '../utils/pricing.js';

export function createPricingCommand(): Command {
  return new Command('pricing')
    .description('Show current LLM provider pricing table')
    .option('--provider <name>', 'Filter by provider')
    .action((opts: { provider?: string }) => {
      const all = getAllPricing();
      const filtered = opts.provider
        ? all.filter((p) => p.provider === opts.provider)
        : all;

      const table = new Table({
        head: [chalk.bold('Provider'), chalk.bold('Model'), chalk.bold('Input /1M'), chalk.bold('Output /1M')],
        style: { head: [], border: [] },
      });

      for (const p of filtered) {
        table.push([
          chalk.blue(p.provider),
          chalk.white(p.model),
          chalk.green(`$${p.inputPer1M.toFixed(2)}`),
          chalk.yellow(`$${p.outputPer1M.toFixed(2)}`),
        ]);
      }

      console.log(chalk.bold('\n  LLM Pricing (per 1M tokens)\n'));
      console.log(table.toString());
      console.log(chalk.dim('\n  Prices are approximate and may change. Always verify with providers.\n'));
    });
}
