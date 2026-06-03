import { jest } from '@jest/globals';

const mockEntry = {
  id: 1, provider: 'anthropic', model: 'claude-sonnet-4-6',
  inputTokens: 1000, outputTokens: 500, costUsd: 0.0105,
  project: 'myapp', note: '', createdAt: '2026-06-03 20:00:00',
};

jest.mock('../services/tracker.js', () => ({
  logUsage: jest.fn().mockReturnValue(mockEntry),
  getCostSummary: jest.fn().mockReturnValue([
    { project: 'myapp', totalCostUsd: 1.23, callCount: 10,
      totalInputTokens: 50000, totalOutputTokens: 25000 },
  ]),
  getRecentEntries: jest.fn().mockReturnValue([mockEntry]),
  getTotalSpent: jest.fn().mockReturnValue(0.5),
}));

jest.mock('../services/budget.js', () => ({
  setBudget: jest.fn(),
  deleteBudget: jest.fn().mockReturnValue(true),
  getAllBudgets: jest.fn().mockReturnValue([
    { id: 1, project: 'myapp', limitUsd: 10, period: 'month', createdAt: '' }
  ]),
  checkAllBudgets: jest.fn().mockReturnValue([
    { project: 'myapp', period: 'month', limitUsd: 10, spentUsd: 5,
      remainingUsd: 5, percentUsed: 50, exceeded: false }
  ]),
}));

import { Command } from 'commander';
import { createLogCommand } from '../commands/log-cmd.js';
import { createReportCommand } from '../commands/report-cmd.js';
import { createBudgetCommand } from '../commands/budget-cmd.js';
import { createPricingCommand } from '../commands/pricing-cmd.js';
import { logUsage } from '../services/tracker.js';
import { setBudget } from '../services/budget.js';

function prog(cmd: Command): Command {
  const p = new Command().exitOverride();
  p.addCommand(cmd);
  return p;
}

describe('commands', () => {
  let logSpy: jest.SpiedFunction<typeof console.log>;
  let errSpy: jest.SpiedFunction<typeof console.error>;

  beforeEach(() => {
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => { logSpy.mockRestore(); errSpy.mockRestore(); jest.clearAllMocks(); });

  describe('log command', () => {
    it('logs usage and prints confirmation', () => {
      prog(createLogCommand()).parse([
        'node', 'sentinel', 'log',
        '-p', 'anthropic', '-m', 'claude-sonnet-4-6', '-i', '1000', '-o', '500',
        '--project', 'myapp',
      ]);
      expect(logUsage).toHaveBeenCalled();
      expect(logSpy).toHaveBeenCalled();
    });

    it('supports cost override', () => {
      prog(createLogCommand()).parse([
        'node', 'sentinel', 'log',
        '-p', 'openai', '-m', 'gpt-4o', '-i', '100', '-o', '50', '--cost', '0.01',
      ]);
      expect(logUsage).toHaveBeenCalled();
    });
  });

  describe('report command', () => {
    it('shows cost summary', () => {
      prog(createReportCommand()).parse(['node', 'sentinel', 'report']);
      expect(logSpy).toHaveBeenCalled();
    });

    it('shows recent entries with --recent flag', () => {
      prog(createReportCommand()).parse(['node', 'sentinel', 'report', '--recent']);
      expect(logSpy).toHaveBeenCalled();
    });

    it('filters by project', () => {
      prog(createReportCommand()).parse(['node', 'sentinel', 'report', '--project', 'myapp']);
      expect(logSpy).toHaveBeenCalled();
    });
  });

  describe('budget command', () => {
    it('sets a budget', () => {
      prog(createBudgetCommand()).parse([
        'node', 'sentinel', 'budget', 'set', 'myapp', '10', '--period', 'month'
      ]);
      expect(setBudget).toHaveBeenCalledWith('myapp', 10, 'month');
    });

    it('checks budgets', () => {
      prog(createBudgetCommand()).parse(['node', 'sentinel', 'budget', 'check']);
      expect(logSpy).toHaveBeenCalled();
    });

    it('deletes a budget', () => {
      const { deleteBudget } = jest.requireMock('../services/budget.js') as { deleteBudget: jest.Mock };
      prog(createBudgetCommand()).parse(['node', 'sentinel', 'budget', 'delete', 'myapp']);
      expect(deleteBudget).toHaveBeenCalledWith('myapp', 'month');
    });

    it('exits 1 for invalid limit', () => {
      const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => { throw new Error('exit'); });
      expect(() =>
        prog(createBudgetCommand()).parse(['node', 'sentinel', 'budget', 'set', 'myapp', 'bad'])
      ).toThrow();
      exitSpy.mockRestore();
    });
  });

  describe('pricing command', () => {
    it('shows pricing table', () => {
      prog(createPricingCommand()).parse(['node', 'sentinel', 'pricing']);
      expect(logSpy).toHaveBeenCalled();
    });

    it('filters by provider', () => {
      prog(createPricingCommand()).parse(['node', 'sentinel', 'pricing', '--provider', 'anthropic']);
      expect(logSpy).toHaveBeenCalled();
    });
  });
});
