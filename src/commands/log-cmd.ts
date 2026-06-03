import { Command } from 'commander';
import chalk from 'chalk';
import { logUsage } from '../services/tracker.js';
import { calculateCost } from '../utils/pricing.js';
import type { Provider } from '../types/index.js';

export function createLogCommand(): Command {
  return new Command('log')
    .description('Log an LLM API usage entry')
    .requiredOption('-p, --provider <provider>', 'Provider: anthropic | openai | gemini | other')
    .requiredOption('-m, --model <model>', 'Model name (e.g. claude-sonnet-4-6)')
    .requiredOption('-i, --input <tokens>', 'Input token count', parseInt)
    .requiredOption('-o, --output <tokens>', 'Output token count', parseInt)
    .option('--project <name>', 'Project name', 'default')
    .option('--note <text>', 'Optional note')
    .option('--cost <usd>', 'Override cost in USD (skip auto-calculation)', parseFloat)
    .action((opts: {
      provider: string; model: string; input: number; output: number;
      project: string; note?: string; cost?: number;
    }) => {
      const provider = opts.provider as Provider;
      const calculatedCost = opts.cost ?? calculateCost(provider, opts.model, opts.input, opts.output);

      const entry = logUsage({
        provider, model: opts.model,
        inputTokens: opts.input, outputTokens: opts.output,
        project: opts.project, note: opts.note,
        costUsd: opts.cost,
      });

      console.log(chalk.green(`✓ Logged [#${entry.id}]`) +
        chalk.dim(` ${opts.provider}/${opts.model}`) +
        ` ${chalk.cyan(opts.input + '+' + opts.output + ' tokens')}` +
        ` ${chalk.yellow('$' + calculatedCost.toFixed(6))}` +
        ` [${chalk.blue(opts.project)}]`
      );
    });
}
