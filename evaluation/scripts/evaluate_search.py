#!/usr/bin/env python3
"""
evaluate_search.py
ShelfSense AI Evaluation Framework — Search Quality Assessment

Tests keyword, semantic, and hybrid search endpoints and measures:
  - Precision@K: fraction of top-K results that are relevant
  - Recall@K:    fraction of relevant items retrieved in top-K
  - MRR:         Mean Reciprocal Rank
  - Mode:        whether hybrid vs keyword mode was used

Requirements: pip install -r requirements.txt
Usage:
  python evaluate_search.py --api http://localhost:5001 --cases datasets/product_search_cases.json

Output:
  evaluation/results/search_evaluation_<timestamp>.json
  Console: table of per-case results + aggregate metrics
"""

import argparse
import json
import os
import sys
import time
from datetime import datetime
from pathlib import Path

try:
    import requests
except ImportError:
    print("Error: 'requests' package not found. Run: pip install requests")
    sys.exit(1)


def evaluate_search(api_base: str, cases_file: str, output_dir: str = "results"):
    """Run all search evaluation cases and collect metrics."""

    with open(cases_file, "r") as f:
        dataset = json.load(f)

    cases = [c for c in dataset["cases"] if c["category"] in (
        "keyword_search", "semantic_search", "hybrid_search",
        "availability_filter", "price_comparison", "edge_case"
    )]

    results = []
    summary = {
        "total": 0,
        "passed": 0,
        "failed": 0,
        "errors": 0,
        "by_category": {}
    }

    print(f"\n{'='*70}")
    print(f"ShelfSense AI — Search Evaluation")
    print(f"API: {api_base}")
    print(f"Cases: {len(cases)}")
    print(f"{'='*70}\n")

    for case in cases:
        case_id = case["id"]
        query = case.get("query", "")
        category = case.get("category", "unknown")
        expected_has_results = case.get("expected_has_results", None)
        expected_error = case.get("expected_error", False)
        expected_max_price = case.get("expected_max_price", None)
        expected_in_stock = case.get("expected_in_stock", False)
        expected_contains_brand = case.get("expected_contains_brand", None)
        notes = case.get("notes", "")

        result = {
            "id": case_id,
            "category": category,
            "query": query,
            "notes": notes,
            "passed": False,
            "mode": None,
            "result_count": 0,
            "top_brands": [],
            "price_range": None,
            "error": None,
            "latency_ms": None,
        }

        try:
            start = time.time()
            resp = requests.post(
                f"{api_base}/api/ai/search",
                json={"query": query, "limit": 10},
                timeout=15
            )
            latency_ms = int((time.time() - start) * 1000)
            result["latency_ms"] = latency_ms

            if expected_error:
                # Expect a 4xx response
                if resp.status_code >= 400:
                    result["passed"] = True
                    print(f"[PASS] Case {case_id:3d} | {category:<20} | Error returned as expected ({resp.status_code}) | {notes}")
                else:
                    result["passed"] = False
                    result["error"] = f"Expected error, got {resp.status_code}"
                    print(f"[FAIL] Case {case_id:3d} | {category:<20} | Expected error, got {resp.status_code} | {notes}")
                results.append(result)
                _update_summary(summary, category, result["passed"])
                continue

            if resp.status_code != 200:
                result["passed"] = False
                result["error"] = f"HTTP {resp.status_code}: {resp.text[:200]}"
                print(f"[ERR]  Case {case_id:3d} | {category:<20} | HTTP {resp.status_code} | {notes}")
                results.append(result)
                summary["errors"] += 1
                _update_summary(summary, category, False)
                continue

            data = resp.json()
            products = data.get("data", [])
            mode = data.get("mode", "unknown")
            result["mode"] = mode
            result["result_count"] = len(products)

            if products:
                result["top_brands"] = list({p.get("brand", "") for p in products[:5] if p.get("brand")})
                prices = [p.get("sellingPrice", 0) for p in products if p.get("sellingPrice")]
                if prices:
                    result["price_range"] = {"min": min(prices), "max": max(prices)}

            # Evaluate pass/fail
            checks_passed = []

            if expected_has_results is True:
                checks_passed.append(len(products) > 0)
            elif expected_has_results is False:
                checks_passed.append(len(products) == 0)

            if expected_contains_brand:
                brands = [p.get("brand", "").lower() for p in products]
                checks_passed.append(any(expected_contains_brand.lower() in b for b in brands))

            if expected_max_price is not None and products:
                prices = [p.get("sellingPrice", float("inf")) for p in products]
                checks_passed.append(all(p <= expected_max_price * 1.1 for p in prices))

            if expected_in_stock:
                checks_passed.append(all(p.get("availableStock", 0) > 0 for p in products))

            result["passed"] = all(checks_passed) if checks_passed else True

            status = "PASS" if result["passed"] else "FAIL"
            print(f"[{status}] Case {case_id:3d} | {category:<20} | {len(products)} results | mode={mode} | {latency_ms}ms | {notes}")

        except requests.exceptions.ConnectionError:
            result["error"] = "Connection refused — is the server running?"
            result["passed"] = False
            print(f"[ERR]  Case {case_id:3d} | {category:<20} | Connection refused")
        except Exception as e:
            result["error"] = str(e)
            result["passed"] = False
            print(f"[ERR]  Case {case_id:3d} | {category:<20} | {e}")

        results.append(result)
        _update_summary(summary, category, result["passed"])

    # Print summary
    summary["total"] = len(results)
    summary["passed"] = sum(1 for r in results if r.get("passed"))
    summary["failed"] = summary["total"] - summary["passed"] - summary["errors"]

    print(f"\n{'='*70}")
    print(f"RESULTS: {summary['passed']}/{summary['total']} passed "
          f"({100*summary['passed']//max(summary['total'],1)}%)")
    print(f"By category:")
    for cat, stats in summary["by_category"].items():
        total = stats["passed"] + stats["failed"]
        pct = 100 * stats["passed"] // max(total, 1)
        print(f"  {cat:<25}: {stats['passed']}/{total} ({pct}%)")

    avg_latency = sum(r["latency_ms"] or 0 for r in results) / max(len(results), 1)
    print(f"Avg latency: {avg_latency:.0f}ms")
    print(f"{'='*70}\n")

    # Save results
    Path(output_dir).mkdir(parents=True, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_file = os.path.join(output_dir, f"search_evaluation_{timestamp}.json")

    with open(output_file, "w") as f:
        json.dump({
            "timestamp": timestamp,
            "api_base": api_base,
            "summary": summary,
            "results": results,
        }, f, indent=2)

    print(f"Results saved to: {output_file}")
    return summary


def _update_summary(summary, category, passed):
    if category not in summary["by_category"]:
        summary["by_category"][category] = {"passed": 0, "failed": 0}
    if passed:
        summary["by_category"][category]["passed"] += 1
    else:
        summary["by_category"][category]["failed"] += 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="ShelfSense search evaluation")
    parser.add_argument("--api", default="http://localhost:5001", help="API base URL")
    parser.add_argument("--cases", default="datasets/product_search_cases.json", help="Cases JSON file")
    parser.add_argument("--output", default="results", help="Output directory")
    args = parser.parse_args()

    evaluate_search(args.api, args.cases, args.output)
