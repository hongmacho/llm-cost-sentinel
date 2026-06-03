export type Provider = 'anthropic' | 'openai' | 'gemini' | 'other';

export interface UsageEntry {
  readonly id: number;
  readonly provider: Provider;
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly costUsd: number;
  readonly project: string;
  readonly note: string;
  readonly createdAt: string;
}

export interface BudgetRule {
  readonly id: number;
  readonly project: string;
  readonly limitUsd: number;
  readonly period: 'day' | 'week' | 'month';
  readonly createdAt: string;
}

export interface BudgetStatus {
  readonly project: string;
  readonly period: 'day' | 'week' | 'month';
  readonly limitUsd: number;
  readonly spentUsd: number;
  readonly remainingUsd: number;
  readonly percentUsed: number;
  readonly exceeded: boolean;
}

export interface ModelPricing {
  readonly provider: Provider;
  readonly model: string;
  readonly inputPer1M: number;
  readonly outputPer1M: number;
}

export interface CostSummary {
  readonly project: string;
  readonly totalCostUsd: number;
  readonly totalInputTokens: number;
  readonly totalOutputTokens: number;
  readonly callCount: number;
}
