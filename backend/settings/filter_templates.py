# backend/settings/filter_templates.py

import json
import os

FILTERS_FILE = os.path.join(os.path.dirname(__file__), "strategyFilters.json")

# Load the filters once when the module loads
with open(FILTERS_FILE, "r") as f:
    FILTER_TEMPLATES = json.load(f)

def get_filter_template(strategy_name: str) -> dict:
    strategy_template = FILTER_TEMPLATES.get(strategy_name)
    if not strategy_template:
        raise Exception(f"Filter template for strategy '{strategy_name}' not found.")
    return strategy_template