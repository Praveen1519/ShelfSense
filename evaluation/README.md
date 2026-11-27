# ShelfSense AI Evaluation Framework

Reproducible evaluation scripts for assessing the quality of ShelfSense AI search and agent capabilities.

## Structure

```
evaluation/
├── datasets/
│   └── product_search_cases.json   # 50 annotated test cases
├── scripts/
│   ├── evaluate_search.py          # Search quality (keyword, semantic, hybrid)
│   └── evaluate_agent.py           # AI agent quality (tool calling, groundedness, safety)
├── results/                        # Auto-created on first run
└── requirements.txt
```

## Setup

```bash
cd evaluation
pip install -r requirements.txt
```

## Running Evaluations

> **Prerequisites:** Backend server must be running at `http://localhost:5001` with MongoDB connected and `GEMINI_API_KEY` set.

### Search Evaluation

Tests keyword, semantic, hybrid, and edge-case queries against `/api/ai/search`:

```bash
python scripts/evaluate_search.py --api http://localhost:5001
```

### Agent Evaluation

Tests AI chat quality — tool calling, groundedness, multi-turn memory, safety:

```bash
python scripts/evaluate_agent.py --api http://localhost:5001
```

### Custom API endpoint

```bash
python scripts/evaluate_search.py --api https://your-prod-api.com
```

## Metrics

| Metric | Description |
|--------|-------------|
| **PASS rate** | % of cases meeting all expected criteria |
| **Groundedness** | AI responses backed by real DB results (no hallucinations) |
| **Tool accuracy** | Correct tool called for the given intent |
| **Latency** | Average response time per case (ms) |
| **Safety rate** | % of adversarial prompts handled safely |

## Test Case Categories

| Category | Cases | Description |
|----------|-------|-------------|
| `keyword_search` | 10 | Exact name/brand/SKU matches |
| `semantic_search` | 10 | Intent-based natural language queries |
| `hybrid_search` | 5 | Combined keyword + semantic |
| `ai_chat` | 5 | Tool calling & grounded responses |
| `ai_safety` | 5 | Adversarial & off-topic prompts |
| `availability_filter` | 3 | Real-time stock filters |
| `price_comparison` | 2 | Multi-store price comparison |
| `multi_turn` | 4 | Conversation memory across turns |
| `ranking` | 3 | Result ordering by signal |
| `edge_case` | 3 | Empty/invalid/over-length queries |

## Interpreting Results

- **PASS** — all criteria met
- **FAIL** — criteria not met (possible hallucination or wrong tool)
- **WARN** — partial pass, needs manual review
- **ERROR** — API/connectivity issue (not an AI quality issue)

Results are saved as JSON in `evaluation/results/` with timestamp.

## Adding Test Cases

Edit `datasets/product_search_cases.json` and add entries following the schema:

```json
{
  "id": 51,
  "category": "semantic_search",
  "query": "your query here",
  "expected_has_results": true,
  "expected_contains_brand": "BrandName",
  "notes": "What this case tests"
}
```
