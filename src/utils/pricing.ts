import type { ModelPricing, Provider } from '../types/index.js';

// Pricing per 1M tokens in USD (as of mid-2026)
const PRICING_TABLE: ReadonlyArray<ModelPricing> = [
  { provider: 'anthropic', model: 'claude-opus-4-8',    inputPer1M: 15.00, outputPer1M: 75.00 },
  { provider: 'anthropic', model: 'claude-sonnet-4-6',  inputPer1M:  3.00, outputPer1M: 15.00 },
  { provider: 'anthropic', model: 'claude-haiku-4-5',   inputPer1M:  0.80, outputPer1M:  4.00 },
  { provider: 'openai',    model: 'gpt-4o',             inputPer1M:  5.00, outputPer1M: 15.00 },
  { provider: 'openai',    model: 'gpt-4o-mini',        inputPer1M:  0.15, outputPer1M:  0.60 },
  { provider: 'openai',    model: 'gpt-4-turbo',        inputPer1M: 10.00, outputPer1M: 30.00 },
  { provider: 'gemini',    model: 'gemini-2.0-flash',   inputPer1M:  0.10, outputPer1M:  0.40 },
  { provider: 'gemini',    model: 'gemini-1.5-pro',     inputPer1M:  3.50, outputPer1M: 10.50 },
];

export function getAllPricing(): ReadonlyArray<ModelPricing> {
  return PRICING_TABLE;
}

export function getPricing(provider: Provider, model: string): ModelPricing | undefined {
  return PRICING_TABLE.find(
    (p) => p.provider === provider && p.model.toLowerCase() === model.toLowerCase()
  );
}

export function calculateCost(
  provider: Provider,
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = getPricing(provider, model);
  if (!pricing) return 0;

  const inputCost  = (inputTokens  / 1_000_000) * pricing.inputPer1M;
  const outputCost = (outputTokens / 1_000_000) * pricing.outputPer1M;
  return Math.round((inputCost + outputCost) * 1_000_000) / 1_000_000;
}
