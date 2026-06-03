import { getAllPricing, getPricing, calculateCost } from '../utils/pricing.js';

describe('pricing', () => {
  describe('getAllPricing', () => {
    it('returns non-empty pricing table', () => {
      const table = getAllPricing();
      expect(table.length).toBeGreaterThan(0);
    });

    it('includes anthropic and openai', () => {
      const table = getAllPricing();
      expect(table.some((p) => p.provider === 'anthropic')).toBe(true);
      expect(table.some((p) => p.provider === 'openai')).toBe(true);
    });
  });

  describe('getPricing', () => {
    it('returns pricing for known model', () => {
      const pricing = getPricing('anthropic', 'claude-sonnet-4-6');
      expect(pricing).toBeDefined();
      expect(pricing?.inputPer1M).toBeGreaterThan(0);
      expect(pricing?.outputPer1M).toBeGreaterThan(0);
    });

    it('is case-insensitive for model name', () => {
      const p1 = getPricing('anthropic', 'claude-sonnet-4-6');
      const p2 = getPricing('anthropic', 'CLAUDE-SONNET-4-6');
      expect(p1).toEqual(p2);
    });

    it('returns undefined for unknown model', () => {
      expect(getPricing('anthropic', 'nonexistent-model-xyz')).toBeUndefined();
    });
  });

  describe('calculateCost', () => {
    it('calculates cost for known model', () => {
      // claude-sonnet-4-6: $3/1M input, $15/1M output
      const cost = calculateCost('anthropic', 'claude-sonnet-4-6', 1_000_000, 0);
      expect(cost).toBeCloseTo(3.0, 4);
    });

    it('calculates combined input+output cost', () => {
      const cost = calculateCost('anthropic', 'claude-haiku-4-5', 500_000, 500_000);
      // $0.80/1M input + $4/1M output = $0.40 + $2.00 = $2.40
      expect(cost).toBeCloseTo(2.40, 3);
    });

    it('returns 0 for unknown model', () => {
      expect(calculateCost('anthropic', 'unknown-model', 1000, 1000)).toBe(0);
    });

    it('returns 0 for zero tokens', () => {
      expect(calculateCost('openai', 'gpt-4o', 0, 0)).toBe(0);
    });
  });
});
