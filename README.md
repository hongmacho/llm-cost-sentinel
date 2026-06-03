# LLM Cost Sentinel

**Track and alert on LLM API spending across providers — a lightweight CLI for cost visibility.**

## Why It Matters

LLM API costs add up fast. Without visibility into which projects, models, and workloads consume the most, your bill becomes a surprise. **LLM Cost Sentinel** gives you:

- **Real-time cost tracking** — Log each API call with input/output tokens, get instant USD cost
- **Per-project budgets** — Set spending limits by day, week, or month and get alerted when exceeded
- **Provider-agnostic** — Track costs across Anthropic, OpenAI, and Gemini in one place
- **Zero dependencies** — Built-in SQLite storage, no external databases required

## Features

- **Log API usage** — `sentinel log -p <provider> -m <model> -i <input> -o <output>` records each call with automatic cost calculation
- **View costs** — `sentinel report` shows cost breakdown by project; `--recent` displays raw entries
- **Set budgets** — `sentinel budget set <project> <$limit>` enforces spending limits per day/week/month
- **Check status** — `sentinel budget check` exits with code 1 if any budget exceeded (CI-friendly)
- **Pricing table** — `sentinel pricing` displays current rates across 8 models and all supported providers

## Installation

```bash
npm install -g llm-cost-sentinel
```

Verify:
```bash
sentinel --version
sentinel --help
```

## Usage

### Log an API Call

Log input/output tokens with automatic cost calculation:

```bash
sentinel log \
  -p anthropic \
  -m claude-sonnet-4-6 \
  -i 1000 \
  -o 500 \
  --project my-app
```

Output:
```
✓ Logged [#1] anthropic/claude-sonnet-4-6 1000+500 tokens $0.010500 [my-app]
```

**Options:**
- `-p, --provider` — `anthropic | openai | gemini | other` (required)
- `-m, --model` — Model name, e.g., `claude-sonnet-4-6` (required)
- `-i, --input` — Input token count (required)
- `-o, --output` — Output token count (required)
- `--project` — Project name (default: `default`)
- `--note` — Optional note for the entry
- `--cost` — Override auto-calculated cost in USD (useful for providers not in pricing table)

### View Cost Reports

Show cost breakdown by project:

```bash
sentinel report
```

Output:
```
  LLM Cost Report

┌─────────┬────────────┬───────┬──────────────┬───────────────┐
│ Project │ Total Cost │ Calls │ Input Tokens │ Output Tokens │
├─────────┼────────────┼───────┼──────────────┼───────────────┤
│ my-app  │ $0.0325    │ 2     │ 3,000        │ 1,300         │
└─────────┴────────────┴───────┴──────────────┴───────────────┘

  Grand total: $0.0325
```

Show recent raw entries instead of summary:

```bash
sentinel report --recent [--limit 20] [--project <name>]
```

Output:
```
┌───┬─────────────────────────────┬──────────┬───────────┬─────────┬──────────────────┐
│ # │ Provider/Model              │ Tokens   │ Cost      │ Project │ Date             │
├───┼─────────────────────────────┼──────────┼───────────┼─────────┼──────────────────┤
│ 2 │ openai/gpt-4o               │ 2000+800 │ $0.022000 │ my-app  │ 2026-06-03 11:33 │
├───┼─────────────────────────────┼──────────┼───────────┼─────────┼──────────────────┤
│ 1 │ anthropic/claude-sonnet-4-6 │ 1000+500 │ $0.010500 │ my-app  │ 2026-06-03 11:33 │
└───┴─────────────────────────────┴──────────┴───────────┴─────────┴──────────────────┘
```

### Manage Budgets

Set a monthly budget for a project:

```bash
sentinel budget set my-app 100 --period month
```

Output:
```
✓ Budget set: my-app — $100 per month
```

Check all budgets and exit with code 1 if exceeded:

```bash
sentinel budget check
```

Output:
```
┌─────────┬────────┬─────────┬─────────┬───────────┬────┐
│ Project │ Period │ Limit   │ Spent   │ Remaining │ %  │
├─────────┼────────┼─────────┼─────────┼───────────┼────┤
│ my-app  │ month  │ $100.00 │ $0.0325 │ $99.9675  │ 0% │
└─────────┴────────┴─────────┴─────────┴───────────┴────┘
```

Remove a budget:

```bash
sentinel budget delete my-app --period month
```

### View Pricing

Show current pricing for all supported models:

```bash
sentinel pricing
```

Output:
```
  LLM Pricing (per 1M tokens)

┌───────────┬───────────────────┬───────────┬────────────┐
│ Provider  │ Model             │ Input /1M │ Output /1M │
├───────────┼───────────────────┼───────────┼────────────┤
│ anthropic │ claude-opus-4-8   │ $15.00    │ $75.00     │
├───────────┼───────────────────┼───────────┼────────────┤
│ anthropic │ claude-sonnet-4-6 │ $3.00     │ $15.00     │
├───────────┼───────────────────┼───────────┼────────────┤
│ anthropic │ claude-haiku-4-5  │ $0.80     │ $4.00      │
├───────────┼───────────────────┼───────────┼────────────┤
│ openai    │ gpt-4o            │ $5.00     │ $15.00     │
├───────────┼───────────────────┼───────────┼────────────┤
│ openai    │ gpt-4o-mini       │ $0.15     │ $0.60      │
├───────────┼───────────────────┼───────────┼────────────┤
│ openai    │ gpt-4-turbo       │ $10.00    │ $30.00     │
├───────────┼───────────────────┼───────────┼────────────┤
│ gemini    │ gemini-2.0-flash  │ $0.10     │ $0.40      │
├───────────┼───────────────────┼───────────┼────────────┤
│ gemini    │ gemini-1.5-pro    │ $3.50     │ $10.50     │
└───────────┴───────────────────┴───────────┴────────────┘
```

Filter by provider:

```bash
sentinel pricing --provider anthropic
```

## Tech Stack

| Component | Version | Purpose |
|-----------|---------|---------|
| Node.js | 22+ | Runtime |
| TypeScript | 5.5 | Type safety |
| Commander.js | 12 | CLI framework |
| Chalk | 4 | Colored output |
| SQLite | Built-in | Cost tracking database |
| Jest | 29 | Testing |

## Supported Models

**Anthropic:** claude-opus-4-8, claude-sonnet-4-6, claude-haiku-4-5

**OpenAI:** gpt-4o, gpt-4o-mini, gpt-4-turbo

**Gemini:** gemini-2.0-flash, gemini-1.5-pro

Pricing data is updated for mid-2026 rates. Always verify current pricing with providers before relying on reports for billing reconciliation.

## License

MIT

---

**Note:** Pricing is approximate and may change. Always verify with official provider documentation.
