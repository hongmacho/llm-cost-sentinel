#!/usr/bin/env node
import { Command } from 'commander';
import { createLogCommand } from './commands/log-cmd.js';
import { createReportCommand } from './commands/report-cmd.js';
import { createBudgetCommand } from './commands/budget-cmd.js';
import { createPricingCommand } from './commands/pricing-cmd.js';

const program = new Command();

program
  .name('sentinel')
  .description('LLM Cost Sentinel — track and alert on AI API spending')
  .version('1.0.0');

program.addCommand(createLogCommand());
program.addCommand(createReportCommand());
program.addCommand(createBudgetCommand());
program.addCommand(createPricingCommand());

program.parse(process.argv);
