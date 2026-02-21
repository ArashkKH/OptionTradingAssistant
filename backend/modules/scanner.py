# backend/core/scanner.py

import requests
from settings.config import load_api_keys
from settings.filter_templates import get_filter_template
from modules.score import process_option_data


# static Api info
OPTION_SAMURAI_BASE_URL = "https://api.optionsamurai.com/v1/scan"
DEVICE_ID = "3151908881"  # Static device ID for API requirement


def fetch_strategy_results(strategy: str) -> list:
    keys = load_api_keys()
    api_key = keys.get("option_samurai")

    if not api_key:
        raise Exception("Option Samurai API key is missing. Please configure it first.")

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "Device-Id": DEVICE_ID,
        "Accept": "*/*"
    }

    all_results = []
    page = 0
    has_more = True


    while has_more:
        base_payload = get_filter_template(strategy)

        payload = {
            **base_payload,
            "strategy": strategy,
            "page": page
        }

        response = requests.post(
            OPTION_SAMURAI_BASE_URL,
            headers=headers,
            json=payload
        )

        if response.status_code != 200:
            raise Exception(f"Option Samurai API error: {response.text}")

        data = response.json()
        results = data.get("items", [])
        all_results.extend(results)
        print(len(all_results))

        has_more = (len(all_results) < data.get("totalCount", 0) )
        page += 1



    # Apply score to each result
    scored_results = process_option_data(all_results)
    return scored_results
